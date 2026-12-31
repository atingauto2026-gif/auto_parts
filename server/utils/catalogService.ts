import type { CatalogCategory, LandingContent, Money, ShopImage, ShopProduct, ShopVariant } from '#shared/types'
import type { H3Event } from 'h3'
import { fallbackLanding, withDedicatedDefaults } from '../data/catalog'
import { correctDescription, correctLanding } from '../data/corrections'
import { db } from './supabase'
import { memo, memoClear } from './memo'
// Short TTLs: the catalogue changes a few times a month, while every SSR render
// needs it. These caches turn 2–4 Supabase round trips per page view into a
// memory lookup; admin imports call clearCatalogCache() to publish immediately.
const PRODUCTS_TTL = 60_000
const PRODUCT_TTL = 120_000
const CATEGORY_TTL = 300_000
// Listing cards never use description_html / landing_content (both large per
// row); omitting them cuts the /api/products payload by roughly half.
const LIST_SELECT = 'id,handle,title,description,product_type,vendor,tags,available_for_sale,featured_image,images,product_variants(*)'
interface DbVariant { id:string; sku:string|null; title:string; price:string; compare_at_price:string|null; currency_code:string; available_for_sale:boolean; inventory_quantity:number|null; selected_options:{name:string;value:string}[]; image:ShopImage|null }
interface DbProduct { id:string; handle:string; title:string; description:string; description_html:string; product_type:string; vendor:string; tags:string[]; available_for_sale:boolean; featured_image:ShopImage|null; images:ShopImage[]; landing_content:LandingContent|null; product_variants?:DbVariant[] }
const gid=(type:string,id:string)=>`gid://supabase/${type}/${id}`
const money=(amount:string|number,currencyCode:string):Money=>({amount:Number(amount).toFixed(2),currencyCode})
function mapProduct(row:DbProduct):ShopProduct {
 const variants:ShopVariant[]=(row.product_variants??[]).map(v=>({id:gid('ProductVariant',v.id),title:v.title,availableForSale:v.available_for_sale,quantityAvailable:v.inventory_quantity,price:money(v.price,v.currency_code),compareAtPrice:v.compare_at_price==null?null:money(v.compare_at_price,v.currency_code),selectedOptions:v.selected_options??[],image:v.image}))
 const prices=variants.map(v=>Number(v.price?.amount??0)), currency=variants[0]?.price?.currencyCode??'AUD'
 const description=correctDescription(row.description)
 return {id:gid('Product',row.id),handle:row.handle,title:row.title,description,descriptionHtml:correctDescription(row.description_html??''),productType:row.product_type,vendor:row.vendor,tags:row.tags??[],availableForSale:row.available_for_sale,featuredImage:row.featured_image,images:row.images??[],priceRange:variants.length?{minVariantPrice:money(Math.min(...prices),currency),maxVariantPrice:money(Math.max(...prices),currency)}:null,compareAtPrice:variants.map(v=>v.compareAtPrice).find(Boolean)??null,variants}
}
function landingFromProduct(product:ShopProduct,stored:LandingContent|null):LandingContent {
 if(stored)return correctLanding(withDedicatedDefaults(stored,product.featuredImage?.url??''))
 const local=fallbackLanding(product.handle); if(local)return local
 const text=product.description.split(/(?<=[.!?])\s+/).filter(Boolean)
 return correctLanding(withDedicatedDefaults({code:product.title.split(/[—–|-]/)[0]?.trim()??product.title,name:product.title.split(/[—–|-]/).slice(1).join(' ').trim()||product.productType,category:product.productType.toLowerCase().replace(/[^a-z0-9]+/g,'-'),categoryLabel:product.productType||'Product',tagline:text[0]??product.title,lead:text.slice(0,2).join(' '),badges:product.tags.slice(0,6),stats:[],highlights:[],why:text.slice(1,7),features:[],metric:null,dataRows:[],gallery:[],safety:[],compare:null,scenarios:[],specs:[],kit:[],video:null,heroImage:product.featuredImage?.url??null,galleryImages:product.images.map(i=>i.url)},product.featuredImage?.url??''))
}
export async function listProducts(event:H3Event):Promise<{source:'supabase';products:ShopProduct[]}> {
 return await memo('catalog:products',PRODUCTS_TTL,async()=>{
  const rows=await db<DbProduct[]>(event,'products',{query:{select:LIST_SELECT,is_published:'eq.true',order:'sort_order.asc,title.asc'}})
  return {source:'supabase' as const,products:rows.map(mapProduct)}
 })
}
export async function getProductDetail(event:H3Event,handle:string):Promise<{source:'supabase';product:ShopProduct;landing:LandingContent}|null>{
 return await memo(`catalog:product:${handle}`,PRODUCT_TTL,async()=>{
  const rows=await db<DbProduct[]>(event,'products',{query:{select:'*,product_variants(*)',handle:`eq.${handle}`,is_published:'eq.true',limit:'1'}})
  const row=rows[0];if(!row)return null
  const product=mapProduct(row);return {source:'supabase' as const,product,landing:landingFromProduct(product,row.landing_content)}
 })
}
export async function listCategories(event:H3Event):Promise<CatalogCategory[]>{
 return await memo('catalog:categories',CATEGORY_TTL,async()=>
  await db<CatalogCategory[]>(event,'categories',{query:{select:'id,label,blurb,image',is_active:'eq.true',order:'sort_order.asc'}}),
 )
}
/** Drop cached catalogue rows (called after an admin import). */
export function clearCatalogCache():void{memoClear('catalog:')}

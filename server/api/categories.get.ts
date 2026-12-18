import { listCategories } from '../utils/catalogService'
export default defineEventHandler(async(event)=>{setHeader(event,'cache-control','public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');return {categories:await listCategories(event),storefrontConfigured:true}})

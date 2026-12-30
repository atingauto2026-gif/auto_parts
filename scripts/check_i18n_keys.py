# -*- coding: utf-8 -*-
"""Find all t('...') / t("...") keys used in .vue files that are missing from the dictionary."""
import re, os, glob

root = os.path.join(os.path.dirname(__file__), "..")
msg_path = os.path.join(root, "app", "i18n", "messages.ts")
msg = open(msg_path, encoding="utf-8").read()
for extra_name in ("messages-extra-de-fr.ts", "messages-extra-it-es.ts"):
    extra_path = os.path.join(root, "app", "i18n", extra_name)
    if os.path.exists(extra_path):
        msg += open(extra_path, encoding="utf-8").read()

# dictionary keys are the double-quoted lines inside the language blocks
dict_keys = set(re.findall(r'^    "((?:[^"\\]|\\.)*)":', msg, re.M))
# unescape basic sequences
def unesc(s):
    return s.replace('\\"', '"').replace("\\'", "'").replace("\\\\", "\\")
dict_keys = {unesc(k) for k in dict_keys}

used = {}
for path in glob.glob(os.path.join(root, "app", "**", "*.vue"), recursive=True):
    txt = open(path, encoding="utf-8").read()
    # t('...') or t("...")
    for m in re.finditer(r"\bt\(\s*'((?:[^'\\]|\\.)*)'", txt):
        used.setdefault(unesc(m.group(1)), set()).add(os.path.relpath(path, root))
    for m in re.finditer(r'\bt\(\s*"((?:[^"\\]|\\.)*)"', txt):
        used.setdefault(unesc(m.group(1)), set()).add(os.path.relpath(path, root))

missing = {k: v for k, v in used.items() if k not in dict_keys}
print(f"dictionary keys: {len(dict_keys)}")
print(f"unique t() keys used: {len(used)}")
print(f"MISSING ({len(missing)}):")
for k in sorted(missing):
    print("  -", repr(k), "::", ", ".join(sorted(missing[k])))

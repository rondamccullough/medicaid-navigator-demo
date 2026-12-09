#!/usr/bin/env python3
"""Daily official-source change detector for Maryland and South Carolina Medicaid."""
import hashlib, json, os, re, sys, urllib.request, urllib.error
from html.parser import HTMLParser
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent
SOURCES = json.loads((ROOT / "sources.json").read_text())
STATE_FILE = ROOT / "state.json"
API = "https://api.github.com"

class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts=[]; self.skip=0
    def handle_starttag(self, tag, attrs):
        if tag in ("script","style","noscript","svg"): self.skip += 1
    def handle_endtag(self, tag):
        if tag in ("script","style","noscript","svg") and self.skip: self.skip -= 1
        if tag in ("p","li","h1","h2","h3","h4","tr","br"): self.parts.append("\n")
    def handle_data(self, data):
        if not self.skip: self.parts.append(data)

def fetch(url):
    req=urllib.request.Request(url, headers={"User-Agent":"RadiantMotivePolicyMonitor/1.0 (official-source change detection; contact Contact@radiantmotivenavigator.com)","Accept":"text/html,application/xhtml+xml"})
    with urllib.request.urlopen(req, timeout=45) as r:
        raw=r.read(8_000_000)
        charset=r.headers.get_content_charset() or "utf-8"
    text=raw.decode(charset, errors="replace")
    parser=TextExtractor(); parser.feed(text)
    normalized=re.sub(r"\s+"," ", " ".join(parser.parts)).strip()
    if len(normalized)<300: raise ValueError("Fetched page contained too little readable text; refusing to treat it as a valid snapshot.")
    return normalized

def gh_request(method, path, payload=None):
    token=os.environ.get("GITHUB_TOKEN")
    if not token: raise RuntimeError("GITHUB_TOKEN is required to open review issues.")
    data=json.dumps(payload).encode() if payload is not None else None
    req=urllib.request.Request(API+path,data=data,method=method,headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"RadiantMotivePolicyMonitor"})
    with urllib.request.urlopen(req,timeout=30) as r: return json.loads(r.read().decode())

def main():
    repo=os.environ["GITHUB_REPOSITORY"]
    now=datetime.now(timezone.utc).isoformat()
    state=json.loads(STATE_FILE.read_text()) if STATE_FILE.exists() else {"version":1,"sources":{}}
    changes=[]; errors=[]; first_run=[]
    for source in SOURCES["sources"]:
        try:
            body=fetch(source["url"])
            digest=hashlib.sha256(body.encode("utf-8")).hexdigest()
            old=state["sources"].get(source["id"],{}).get("sha256")
            state["sources"][source["id"]]={"sha256":digest,"checked_at":now,"url":source["url"],"state":source["state"]}
            if old is None: first_run.append(source)
            elif old != digest: changes.append(source)
            print(f"OK {source['id']} sha256={digest[:12]} changed={old is not None and old != digest}")
        except Exception as exc:
            errors.append((source,str(exc)))
            print(f"ERROR {source['id']}: {exc}",file=sys.stderr)
    STATE_FILE.write_text(json.dumps(state,indent=2)+"\n")
    # The first successful run establishes a baseline; it does not call every existing page a new policy.
    for source in changes:
        title=f"[Policy review] {source['state']} — {source['category']} changed"
        body_text=(
            f"An official source page differs from its last recorded snapshot. This is a **review candidate**, "
            f"not a confirmed policy change.\n\n"
            f"- State: {source['state']}\n- Source: {source['category']}\n"
            f"- Checked (UTC): {now}\n- Official source: {source['url']}\n\n"
            "## Required human review\n"
            "1. Open the official source and identify the new or revised item.\n"
            "2. Determine whether it is proposed, final, informational, corrected, or an implementation notice.\n"
            "3. Record publication and effective dates separately.\n"
            "4. Identify the exact Navigator pathway/content affected.\n"
            "5. Verify the interpretation with the official document before editing the demo.\n"
            "6. Update the state source register and review date only after verification.\n\n"
            "**No demo content is changed or published by this monitor.** Page redesigns and routine updates can also trigger this alert."
        )
        # Avoid duplicate open alerts for the same source.
        query=urllib.parse.quote(f'repo:{repo} is:issue is:open in:title "{source["id"]}"')
        try:
            found=gh_request("GET",f"/search/issues?q={query}")
            if found.get("total_count",0):
                print(f"OPEN ISSUE ALREADY EXISTS: {source['id']}")
                continue
            issue=gh_request("POST",f"/repos/{repo}/issues",{"title":title+" ("+source["id"]+")","body":body_text,"labels":["policy-review"]})
            print("CREATED REVIEW ISSUE",issue.get("html_url"))
        except Exception as exc:
            errors.append((source,"Could not create GitHub review issue: "+str(exc)))
    print(f"SUMMARY changed={len(changes)} first_run_baselines={len(first_run)} errors={len(errors)}")
    if errors:
        # Fail the run visibly so a broken source is not mistaken for a clean check.
        raise RuntimeError(f"{len(errors)} official source(s) could not be checked; see logs.")
if __name__=="__main__":
    import urllib.parse
    main()

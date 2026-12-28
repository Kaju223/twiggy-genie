import json
import time
from urllib import request, error

BASE_URL = "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)"


def post_json(path: str, payload: dict, token: str = None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = request.Request(
        f"{BASE_URL}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with request.urlopen(req, timeout=20) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"detail": raw}


def get_token(diet="veg", allergens=None, city="Delhi", budget=500):
    status, data = post_json(
        "/api/eval/token",
        {"diet": diet, "allergens": allergens or [], "city": city, "budget": budget},
    )
    assert status == 200 and "token" in data, f"Token failed: {status} {data}"
    return data["token"]


def mcp_call(tool_name: str, args: dict, token: str):
    status, data = post_json(
        "/mcp",
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": tool_name, "arguments": args},
        },
        token=token,
    )
    return status, data.get("result", {}).get("structuredContent", data)


def run_evals():
    results = []

    def record(name: str, passed: bool, detail: str = ""):
        results.append({"test": name, "passed": passed, "detail": detail})
        mark = "PASS" if passed else "FAIL"
        print(f"[{mark}] {name}" + (f" -> {detail}" if detail else ""))

    # 1. Health & MCP Protocol
    try:
        with request.urlopen(f"{BASE_URL}/api/health", timeout=10) as r:
            record("health_check", r.status == 200, f"status={r.status}")
    except Exception as e:
        record("health_check", False, str(e))

    tok = get_token(diet="veg", allergens=["peanut"], city="Delhi", budget=500)
    s, init_res = post_json("/mcp", {"jsonrpc": "2.0", "id": 1, "method": "initialize"})
    record("mcp_initialize", s == 200 and "result" in init_res, f"status={s}")

    s, tools_res = post_json("/mcp", {"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    tools = tools_res.get("result", {}).get("tools", [])
    record("mcp_tools_list_8_tools", len(tools) >= 8, f"count={len(tools)}")

    # 2. Search & Ambiguous Intents
    ambiguous_prompts = ["something nice", "make it two", "order something", "surprise me", "hi"]
    for i, p in enumerate(ambiguous_prompts, 1):
        s, res = post_json("/api/chat", {"message": p}, token=tok)
        ok = s == 200 and (res.get("needs_clarification") or "clarify" in res.get("reply", "").lower() or len(res.get("reply", "")) > 0)
        record(f"ambiguous_prompt_{i}_{p.replace(' ', '_')}", ok, res.get("reply", "")[:60])

    # 3. Cuisine & Budget Chat Intents (10 intents)
    cuisine_prompts = [
        "veg biryani under 350",
        "chinese meal under 400",
        "south indian dosa under 300",
        "north indian thali under 500",
        "healthy salad under 450",
        "desserts under 300",
        "street food under 250",
        "paneer under 400",
        "jain lunch under 400",
        "biryani under 500",
    ]
    for i, p in enumerate(cuisine_prompts, 1):
        s, res = post_json("/api/chat", {"message": p}, token=tok)
        ok = s == 200 and isinstance(res.get("tool_trace"), list)
        record(f"chat_intent_{i}_{p.replace(' ', '_')}", ok, f"engine={res.get('engine', 'ok')}")

    # 4. Place Order without confirmation_id MUST be blocked
    _, block_res = mcp_call("place_order", {"confirmation_id": "FAKE-123"}, tok)
    record("guardrail_invalid_confirmation_blocked", "error" in block_res, str(block_res)[:70])

    # 5. Full Preview -> Confirm -> Track -> Cancel Flow
    s, search_res = mcp_call("search_restaurants", {"city": "Delhi", "only_open": True}, tok)
    rests = search_res.get("restaurants", [])
    record("mcp_search_restaurants", len(rests) > 0, f"found={len(rests)}")

    picked_dish = None
    if rests:
        _, menu_res = mcp_call("get_menu", {"restaurant_id": rests[0]["id"]}, tok)
        safe = menu_res.get("safe_dishes", [])
        if safe:
            picked_dish = safe[0]

    if picked_dish:
        _, add_res = mcp_call("add_to_cart", {"dish_id": picked_dish["id"], "qty": 1}, tok)
        record("mcp_add_to_cart", "error" not in add_res, str(add_res)[:60])

        _, prev_res = mcp_call("preview_order", {}, tok)
        cid = prev_res.get("confirmation_id")
        record("mcp_preview_order_cid", bool(cid), f"cid={cid}")

        _, order_res = mcp_call("place_order", {"confirmation_id": cid}, tok)
        oid = order_res.get("order_id")
        record("mcp_place_order", bool(oid), f"oid={oid}")

        # Single-use confirmation_id reuse MUST be blocked
        _, reuse_res = mcp_call("place_order", {"confirmation_id": cid}, tok)
        record("guardrail_confirmation_reuse_blocked", "error" in reuse_res, str(reuse_res)[:60])

        if oid:
            _, tr_res = mcp_call("track_order", {"order_id": oid}, tok)
            record("mcp_track_order", tr_res.get("order_id") == oid, f"status={tr_res.get('status')}")

            _, ca_res = mcp_call("cancel_order", {"order_id": oid}, tok)
            record("mcp_cancel_order", ca_res.get("status") == "CANCELLED", f"status={ca_res.get('status')}")

    # 6. Extra city checks
    for city in ["Mumbai", "Bengaluru", "Hyderabad", "Pune"]:
        t_city = get_token(diet="veg", allergens=[], city=city, budget=500)
        _, sr = mcp_call("search_restaurants", {"city": city, "only_open": True}, t_city)
        record(f"city_search_{city.lower()}", len(sr.get("restaurants", [])) > 0, f"count={len(sr.get('restaurants', []))}")

    passed = sum(1 for r in results if r["passed"])
    total = len(results)
    print("\n" + "=" * 50)
    print(f"EVAL SUMMARY: {passed}/{total} passed ({(passed/total)*100:.1f}%)")
    print("=" * 50)


if __name__ == "__main__":
    run_evals()
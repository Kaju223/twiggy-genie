# Twiggy Genie — Architecture

## Overview
Twiggy Genie is a full-stack AI food-ordering platform with three parts:
1. **Commerce Backend (FastAPI):** Auth, user profiles (diet, allergens, budget, city/address), catalog seeded from the dataset, carts, orders, and lifecycle simulator (`PLACED -> ACCEPTED -> PREPARING -> OUT_FOR_DELIVERY -> DELIVERED`).
2. **MCP Server (`/mcp`):** Remote Streamable HTTP endpoint with per-user bearer auth exposing `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, and `cancel_order`.
3. **Genie Web Agent (React/Vite):** Streaming chat with visible tool calls, live cart state, restaurant/menu browsing (`Restaurants.jsx`, `RestaurantMenu.jsx`), cart checkout, and order tracking.

## Key Modules (`backend/`)
- `main.py`: FastAPI entry point, auth/profile routes, commerce endpoints, and `POST /api/eval/token`.
- `mcp_server.py`: MCP tool schemas and per-user auth.
- `guardrails.py`: Code-level diet, allergen, `> ₹2,000` re-confirmation, and prompt-injection sanitization.
- `models.py`, `database.py`, `seed.py`: Persistence (`twiggy.db`) and dataset seeding.
- `eval.py`: Reproducible sample-intent evaluation runner.

## Deployment
- **Backend & MCP:** Render (`uvicorn main:app --host 0.0.0.0 --port $PORT`).
- **Frontend:** Vercel (`VITE_API_BASE_URL` pointing to Render URL).

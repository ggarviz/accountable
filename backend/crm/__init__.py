"""The sales CRM, the first business area: organizations, contacts, deals, activities and the dashboard.

An area offers `router`, its routes, and `load_sample_data(conn, today)`. main.py lists the areas.
"""

from fastapi import APIRouter

from backend.crm import activities, contacts, dashboard, deals, organizations
from backend.crm.sample_data import load as load_sample_data

router = APIRouter()
for _module in (organizations, contacts, deals, activities, dashboard):
    router.include_router(_module.router)

__all__ = ["router", "load_sample_data"]

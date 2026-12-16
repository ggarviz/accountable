"""Accountable's backend: a FastAPI app over SQLite.

The modules at this level are shared by every business area and know nothing about any of them.
Each area, such as the sales CRM in `crm/`, sits in its own package.
"""

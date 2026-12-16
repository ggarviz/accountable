"""The CRM's sample data (SAMPLE-1 to SAMPLE-4).

The fictional organizations, people and deals are those of the mockups (docs/mockups/shared/mock-data.js).
Every date is written as a number of days from the day the data is loaded, so the same data loads
every time, shifted to that day. Nothing in the past is later than yesterday.

Each deal's history is a path of stages with their days. The first is the stage the deal was created
at; each later one is a stage change. A won or lost deal's close date is the day of its last step.

Activities are written by hand where the dashboard shows them: the follow-ups and the last week.
The rest are made from templates by a random generator with a fixed seed.
"""

import random
from datetime import date, datetime, time, timedelta, timezone
from typing import NamedTuple

from sqlalchemy import Connection, insert

from backend.crm.deal_rules import CLOSED_STAGES, USUAL_PROBABILITY, first_furthest, furthest_after
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes

SEED = 2026

# Name, industry, website (on the reserved .example domain), notes.
ORGANIZATIONS = [
    ("Brightline Logistics", "Logistics", "brightline.example", "Regional freight carrier with 40 trucks. Wants customers to see where their loads are."),
    ("Kestrel Analytics", "Data analytics", "kestrel.example", "Small analytics consultancy. Buys training and tools every year."),
    ("Harbor & Pine Dental", "Healthcare", "harborandpine.example", "Three dental clinics. The practice manager makes the buying decisions."),
    ("Solano Credit Union", "Financial services", "solanocu.example", "Member-owned credit union. Every contract goes through a long security review."),
    ("Tidewater Academy", "Education", "tidewater.example", "Private school for grades 6 to 12. The budget is set each spring."),
    ("Ironwood Fabrication", "Manufacturing", "ironwood.example", "Metal fabrication shop with two plants."),
    ("Copperleaf Hotels", "Hospitality", "copperleaf.example", "Five boutique hotels on the coast."),
    ("Northgate Media", "Media", "northgate.example", "Publishes two magazines and a network of podcasts."),
    ("Meadowlark Foods", "Food and beverage", "meadowlark.example", "Grocery chain with 12 stores."),
    ("Sunfield Energy", "Energy", "sunfield.example", None),
    ("Granite Peak Builders", "Construction", "granitepeak.example", "Commercial builder. Busy from spring to fall."),
    ("Bluestem Farms", "Agriculture", "bluestem.example", None),
]

# First name, last name, organization, job title, status. Every main contact of a won deal is a customer.
CONTACTS = [
    ("Maria", "Chen", "Brightline Logistics", "Operations Director", "customer"),
    ("Kevin", "Walsh", "Brightline Logistics", "IT Manager", "qualified"),
    ("Nora", "Fields", "Brightline Logistics", "Dispatch Lead", "lead"),
    ("David", "Okafor", "Kestrel Analytics", "Managing Partner", "customer"),
    ("Leah", "Brooks", "Kestrel Analytics", "Data Engineer", "lead"),
    ("Ana", "Lima", "Kestrel Analytics", "Analyst", "lead"),
    ("Aisha", "Patel", "Harbor & Pine Dental", "Practice Manager", "customer"),
    ("Ryan", "Doyle", "Harbor & Pine Dental", "Office Manager", "lead"),
    ("Jorge", "Ramos", "Harbor & Pine Dental", "Lead Dentist", "qualified"),
    ("Priya", "Raman", "Solano Credit Union", "Chief Operating Officer", "customer"),
    ("Marcus", "Hill", "Solano Credit Union", "Head of Security", "qualified"),
    ("Julia", "Novak", "Solano Credit Union", "Chief Financial Officer", "lead"),
    ("Grace", "Kim", "Tidewater Academy", "IT Director", "customer"),
    ("Owen", "Price", "Tidewater Academy", "Head of School", "qualified"),
    ("Lena", "Fischer", "Tidewater Academy", "Finance Manager", "lead"),
    ("Tom", "Becker", "Ironwood Fabrication", "Plant Manager", "customer"),
    ("Carla", "Mendes", "Ironwood Fabrication", "Quality Lead", "qualified"),
    ("Victor", "Lang", "Ironwood Fabrication", "Owner", "lead"),
    ("Elena", "Rossi", "Copperleaf Hotels", "Director of Guest Experience", "customer"),
    ("Paul", "Grant", "Copperleaf Hotels", "IT Manager", "qualified"),
    ("Mei", "Tanaka", "Copperleaf Hotels", "Revenue Manager", "lead"),
    ("Lucas", "Moreau", "Northgate Media", "Head of Digital", "customer"),
    ("Sofia", "Alvarez", "Northgate Media", "Ad Sales Director", "lead"),
    ("Ethan", "Clarke", "Northgate Media", "Podcast Producer", "lead"),
    ("Hannah", "Lee", "Meadowlark Foods", "VP of Operations", "customer"),
    ("Derek", "Shaw", "Meadowlark Foods", "Store Systems Lead", "qualified"),
    ("Amy", "Collins", "Meadowlark Foods", "Marketing Manager", "lead"),
    ("Sam", "Ortiz", "Sunfield Energy", "Engineering Manager", "customer"),
    ("Fatima", "Yusuf", "Sunfield Energy", "Grid Analyst", "qualified"),
    ("Noah", "Bennett", "Sunfield Energy", "Procurement Lead", "lead"),
    ("James", "Whitfield", "Granite Peak Builders", "Project Director", "customer"),
    ("Holly", "Burke", "Granite Peak Builders", "Safety Manager", "qualified"),
    ("Ian", "Ross", "Granite Peak Builders", "Estimator", "lead"),
    ("Ben", "Carter", "Bluestem Farms", "Farm Manager", "customer"),
    ("Ruth", "Carter", "Bluestem Farms", "Bookkeeper", "lead"),
    ("Will", "Harper", "Bluestem Farms", "Agronomist", "qualified"),
    ("Dana", "Wright", None, "Independent consultant", "customer"),
    ("Tessa", "Morgan", None, "Freelance project manager", "qualified"),
    ("Malik", "Johnson", None, None, "lead"),
    ("Rosa", None, None, None, "lead"),
]


class SampleDeal(NamedTuple):
    name: str
    organization: str | None
    contact: str | None
    dollars: int
    path: str
    """Stages with their days, oldest first, such as "new -64, qualified -40"."""
    close: int | None = None
    """The close date of an open deal, in days from today. A closed deal's is its last step."""


D = SampleDeal

# Each column in board order, top first.
DEALS = [
    D("Fleet tracking pilot", "Brightline Logistics", "Maria Chen", 18_000, "new -12", 45),
    D("Patient portal", "Harbor & Pine Dental", "Aisha Patel", 24_500, "new -20", 59),
    D("Data warehouse audit", "Kestrel Analytics", "David Okafor", 32_000, "new -9", 73),
    D("Menu analytics", "Meadowlark Foods", "Hannah Lee", 12_500, "new -26", 80),
    D("Solar monitoring", "Sunfield Energy", "Sam Ortiz", 41_000, "new -6", 94),
    D("Crop yield dashboard", "Bluestem Farms", None, 20_000, "new -15", 106),
    D("Member onboarding", "Solano Credit Union", "Priya Raman", 46_000, "new -48, qualified -30", 38),
    D("Campus Wi-Fi survey", "Tidewater Academy", "Grace Kim", 15_500, "new -70, qualified -52", -11),
    D("Shop floor sensors", "Ironwood Fabrication", "Tom Becker", 58_000, "qualified -22", 56),
    D("Booking engine upgrade", "Copperleaf Hotels", "Elena Rossi", 39_000, "new -41, qualified -19", 31),
    D("Ad inventory sync", "Northgate Media", "Lucas Moreau", 28_000, "new -35, qualified -14", 49),
    D("Website redesign", "Brightline Logistics", "Maria Chen", 36_000, "new -64, qualified -45, proposal -18", 7),
    D("Site safety app", "Granite Peak Builders", "James Whitfield", 52_500, "new -58, qualified -37, proposal -16", 24),
    D("Loyalty program", "Meadowlark Foods", "Hannah Lee", 44_000,
      "new -96, qualified -75, proposal -54, negotiation -33, proposal -10", -15),
    D("Grid forecasting", "Sunfield Energy", "Sam Ortiz", 68_500, "new -50, qualified -33, proposal -11", 43),
    D("Learning platform", "Tidewater Academy", "Grace Kim", 30_000, "new -44, qualified -25, proposal -3", 65),
    D("Analytics retainer 2027", "Kestrel Analytics", "David Okafor", 72_000,
      "new -88, qualified -66, proposal -42, negotiation -13", 16),
    D("Fraud alerts", "Solano Credit Union", "Priya Raman", 54_500,
      "new -110, qualified -86, proposal -60, negotiation -29", -5),
    D("Guest Wi-Fi rollout", "Copperleaf Hotels", "Elena Rossi", 33_000,
      "new -52, qualified -36, proposal -20, negotiation -1", 4),
    D("ERP integration", "Ironwood Fabrication", "Tom Becker", 45_000,
      "new -77, qualified -55, proposal -31, negotiation -8", 28),
    D("Dispatch dashboard", "Brightline Logistics", "Maria Chen", 39_500,
      "new -60, qualified -41, proposal -25, negotiation -12, won -1"),
    D("Annual license", "Northgate Media", "Lucas Moreau", 64_000,
      "new -75, qualified -58, proposal -44, negotiation -33, won -21"),
    D("Reservation kiosk", "Copperleaf Hotels", "Elena Rossi", 44_400,
      "new -95, qualified -80, proposal -62, negotiation -50, won -39"),
    D("Payroll migration", "Granite Peak Builders", "James Whitfield", 47_250,
      "new -118, qualified -97, proposal -80, negotiation -68, won -55"),
    D("Inventory scanners", "Meadowlark Foods", "Hannah Lee", 52_800,
      "new -140, qualified -120, proposal -101, negotiation -90, won -78"),
    D("Data team training", "Kestrel Analytics", "David Okafor", 39_000,
      "new -128, qualified -112, proposal -99, won -90"),
    D("Irrigation alerts", "Bluestem Farms", "Ben Carter", 27_900,
      "new -160, qualified -140, proposal -126, negotiation -118, won -110"),
    D("Bid tracker", "Granite Peak Builders", "James Whitfield", 38_250,
      "new -185, qualified -166, proposal -150, negotiation -140, won -131"),
    D("Podcast analytics", "Northgate Media", "Lucas Moreau", 29_600,
      "qualified -190, proposal -172, negotiation -162, won -153"),
    D("Meter data pipeline", "Sunfield Energy", "Sam Ortiz", 37_500,
      "new -230, qualified -210, proposal -192, negotiation -181, won -172"),
    D("Inventory forecasting", "Meadowlark Foods", "Hannah Lee", 46_800,
      "new -245, qualified -226, proposal -207, negotiation -197, won -188"),
    D("Course catalog", "Tidewater Academy", "Grace Kim", 35_900,
      "new -262, qualified -243, proposal -224, negotiation -216, won -208"),
    D("Mobile banking review", "Solano Credit Union", "Priya Raman", 30_500,
      "new -290, qualified -268, proposal -250, negotiation -239, won -230"),
    D("Quality checks app", "Ironwood Fabrication", "Tom Becker", 41_900,
      "new -305, qualified -286, proposal -268, negotiation -259, won -251"),
    D("Front desk tablets", "Copperleaf Hotels", "Elena Rossi", 18_750,
      "new -318, qualified -300, proposal -285, won -272"),
    D("BI starter pack", "Kestrel Analytics", "David Okafor", 32_500,
      "new -345, qualified -327, proposal -310, negotiation -301, won -293"),
    D("Clinic scheduling", "Harbor & Pine Dental", "Aisha Patel", 28_700,
      "new -362, qualified -342, proposal -326, negotiation -316, won -307"),
    D("Warehouse labels", "Brightline Logistics", "Maria Chen", 24_500,
      "new -380, qualified -362, proposal -347, negotiation -338, won -329"),
    D("Strategy workshop", None, "Dana Wright", 2_000, "new -372, proposal -360, won -350"),
    D("Telehealth add-on", "Harbor & Pine Dental", "Aisha Patel", 22_000,
      "new -80, qualified -61, proposal -40, lost -27"),
    D("Drone survey", "Bluestem Farms", "Ben Carter", 31_500, "new -90, qualified -70, lost -46"),
    D("Content CMS", "Northgate Media", "Lucas Moreau", 26_800,
      "new -150, qualified -128, proposal -110, negotiation -96, lost -84"),
    D("Alumni portal", "Tidewater Academy", "Grace Kim", 18_000, "new -190, lost -154"),
    D("Battery storage study", "Sunfield Energy", "Sam Ortiz", 42_000,
      "new -250, qualified -228, proposal -210, lost -195"),
    D("Card rewards app", "Solano Credit Union", "Priya Raman", 25_500, "new -290, qualified -270, lost -244"),
    D("Event booking site", "Copperleaf Hotels", "Elena Rossi", 14_500,
      "new -320, qualified -301, proposal -290, lost -281"),
    D("Fleet telematics", "Brightline Logistics", "Maria Chen", 16_000,
      "new -360, qualified -345, proposal -333, negotiation -327, lost -322"),
    D("Statewide fleet rollout", "Brightline Logistics", None, 120_000,
      "new -470, qualified -440, proposal -415, negotiation -398, lost -380"),
]


class SampleActivity(NamedTuple):
    type: str
    on: str
    """The contact's full name or the deal's name it is logged on."""
    description: str
    day: int
    at: str
    """The time of day it happened, in UTC."""
    follow_up: int | None = None
    """The follow-up date, in days from today."""
    done: bool = False


A = SampleActivity

ACTIVITIES = [
    # Follow-ups: 4 overdue, 6 due in the next 14 days, 3 later and 4 done.
    A("call", "James Whitfield", "Confirm the site visit date", -12, "17:20", -6),
    A("note", "Fraud alerts", "Send the revised quote", -9, "21:05", -5),
    A("call", "Grace Kim", "Call back about the survey scope", -8, "16:40", -3),
    A("note", "Loyalty program", "Chase the legal review", -7, "22:10", -1),
    A("note", "Analytics retainer 2027", "Prepare the renewal terms", -6, "18:30", 0),
    A("email", "Website redesign", "Follow up on the proposal", -4, "19:45", 2),
    A("call", "Priya Raman", "Intro call with the CFO", -5, "15:50", 3),
    A("email", "Guest Wi-Fi rollout", "Send the contract draft", -2, "17:05", 6),
    A("call", "Tom Becker", "Demo for the operations team", -3, "20:15", 8),
    A("note", "Site safety app", "Check budget approval", -4, "16:25", 13),
    A("call", "Solar monitoring", "Plan the site survey", -5, "18:10", 21),
    A("email", "Lucas Moreau", "Send the renewal reminder", -10, "19:00", 40),
    A("note", "Kevin Walsh", "Check in after their busy season", -14, "17:35", 60),
    A("call", "Dispatch dashboard", "Book the kickoff meeting", -15, "18:20", -10, True),
    A("email", "Annual license", "Send the signed contract", -26, "16:15", -22, True),
    A("note", "Hannah Lee", "Confirm the delivery date", -30, "20:40", -20, True),
    A("call", "Fraud alerts", "Review the security questionnaire", -40, "17:55", -32, True),
    # The last week.
    A("call", "Website redesign", "Wants a phased launch, starting with the tracking page.", -1, "18:15"),
    A("email", "Analytics retainer 2027", "Sent the 2027 retainer terms.", -1, "23:05"),
    A("note", "Elena Rossi", "Prefers calls after 3 PM Eastern.", -1, "21:30"),
    A("call", "Site safety app", "Budget confirmed. Board sign-off is due next month.", -4, "17:45"),
    A("email", "Fleet tracking pilot", "Shared two case studies from other logistics firms.", -5, "22:10"),
    A("note", "Fraud alerts", "Security review passed. Pricing is the last open point.", -6, "19:00"),
    A("call", "Loyalty program", "On hold until their legal team signs off.", -7, "23:30"),
]

TEMPLATES = {
    "call": [
        "Walked through the pricing options.",
        "Discussed the timeline and next steps.",
        "Answered questions about data security.",
        "Reviewed the scope with the project lead.",
        "Checked how the current setup is working for them.",
        "Talked through the support plan.",
        "Covered the main requirements and who signs off.",
    ],
    "email": [
        "Sent the product overview.",
        "Shared a case study from a similar customer.",
        "Sent the notes from our last meeting.",
        "Sent an updated quote.",
        "Shared the draft project plan.",
        "Answered their questions about onboarding.",
        "Sent a calendar invite for the next review.",
    ],
    "note": [
        "The decision is made by a small committee.",
        "Their budget is reviewed each quarter.",
        "Prefers short calls with a clear agenda.",
        "Asked us to keep their finance team copied.",
        "Interested in a multi-year agreement.",
        "Comparing us with one other supplier.",
        "Needs the work finished before their busy season.",
    ],
}

GENERATED_UNTIL = -8
"""Generated activities are at least this many days old, so the last week is the hand-written one."""

CONTACT_ACTIVITIES_FROM = -300


def _parse_path(text: str) -> list[tuple[str, int]]:
    path = [(stage, int(day)) for stage, day in (step.split() for step in text.split(","))]
    days = [day for _, day in path]
    if days != sorted(set(days)) or days[-1] > -1:
        raise ValueError(f"The days of {text!r} must go forward and end by yesterday")
    return path


def load(conn: Connection, today: date) -> None:
    """Load the sample data into empty tables, with every date counted from `today`."""
    rng = random.Random(SEED)

    def moment(day: int, at: time) -> datetime:
        return datetime.combine(today + timedelta(days=day), at, tzinfo=timezone.utc)

    def working_hours() -> time:
        """A time from 15:00 to 21:55 UTC: working hours across the United States."""
        return time(rng.randint(15, 21), rng.randrange(0, 60, 5))

    def add_activity(day: int, at: time, values: dict) -> None:
        happened = moment(day, at)
        conn.execute(
            insert(activities).values(
                values | {"occurred_at": happened, "created_at": happened, "updated_at": happened}
            )
        )

    def generate_activities(target: dict, first_day: int, last_day: int, count: int) -> None:
        last_day = min(last_day, GENERATED_UNTIL)
        if first_day > last_day:
            return
        for _ in range(count):
            kind = rng.choice(sorted(TEMPLATES))
            add_activity(
                rng.randint(first_day, last_day),
                working_hours(),
                target | {"type": kind, "description": rng.choice(TEMPLATES[kind])},
            )

    created = moment(-500, time(16, 0))
    organization_ids: dict[str, int] = {}
    for name, industry, website, notes in ORGANIZATIONS:
        organization_ids[name] = conn.execute(
            insert(organizations).values(
                name=name,
                website=f"https://{website}",
                industry=industry,
                notes=notes,
                created_at=created,
                updated_at=created,
            )
        ).inserted_primary_key[0]
    websites = {name: website for name, _, website, _ in ORGANIZATIONS}

    contact_ids: dict[str, int] = {}
    for number, (first, last, organization, job_title, status) in enumerate(CONTACTS):
        full_name = f"{first} {last}" if last else first
        if organization:
            email = f"{first}.{last}@{websites[organization]}".lower()
        else:
            email = f"{first}.{last}@mail.example".lower() if last else None
        contact_ids[full_name] = conn.execute(
            insert(contacts).values(
                first_name=first,
                last_name=last,
                email=email,
                phone=f"(415) 555-01{number:02d}",
                job_title=job_title,
                organization_id=organization_ids.get(organization),
                status=status,
                created_at=created,
                updated_at=created,
            )
        ).inserted_primary_key[0]

    deal_ids: dict[str, int] = {}
    next_position: dict[str, int] = {}
    for deal in DEALS:
        path = _parse_path(deal.path)
        stage, last_day = path[-1]
        times = [working_hours() for _ in path]
        furthest = first_furthest(path[0][0])
        for step_stage, _ in path[1:]:
            furthest = furthest_after(furthest, step_stage)
        close_day = last_day if stage in CLOSED_STAGES else deal.close
        if (stage in CLOSED_STAGES) != (deal.close is None):
            raise ValueError(f"{deal.name}: give a close date for open deals only")
        position = next_position.get(stage, 0)
        next_position[stage] = position + 1
        deal_id = conn.execute(
            insert(deals).values(
                name=deal.name,
                organization_id=organization_ids.get(deal.organization),
                main_contact_id=contact_ids.get(deal.contact),
                stage=stage,
                value_cents=deal.dollars * 100,
                probability=USUAL_PROBABILITY[stage],
                close_date=today + timedelta(days=close_day),
                position=position,
                furthest_stage=furthest,
                created_at=moment(path[0][1], times[0]),
                updated_at=moment(last_day, times[-1]),
            )
        ).inserted_primary_key[0]
        deal_ids[deal.name] = deal_id
        for (from_stage, _), (to_stage, day), at in zip(path, path[1:], times[1:]):
            changed = moment(day, at)
            conn.execute(
                insert(stage_changes).values(
                    deal_id=deal_id,
                    from_stage=from_stage,
                    to_stage=to_stage,
                    changed_at=changed,
                    created_at=changed,
                    updated_at=changed,
                )
            )
        end_day = last_day if stage in CLOSED_STAGES else -1
        generate_activities({"deal_id": deal_id}, path[0][1], end_day, rng.randint(1, 3))

    for contact_id in contact_ids.values():
        generate_activities({"contact_id": contact_id}, CONTACT_ACTIVITIES_FROM, -1, rng.randint(0, 1))

    for activity in ACTIVITIES:
        if activity.on in deal_ids:
            target = {"deal_id": deal_ids[activity.on]}
        else:
            target = {"contact_id": contact_ids[activity.on]}
        follow_up = today + timedelta(days=activity.follow_up) if activity.follow_up is not None else None
        add_activity(
            activity.day,
            time.fromisoformat(activity.at),
            target
            | {
                "type": activity.type,
                "description": activity.description,
                "follow_up_date": follow_up,
                "follow_up_done": activity.done,
            },
        )

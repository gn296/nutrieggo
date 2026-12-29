from fastapi import APIRouter, BackgroundTasks, Request

from app.core.limits import client_ip, enquiry_limit
from app.db.session import Db
from app.schemas.enquiries import EnquiryIn, EnquiryReceipt
from app.services import enquiries

router = APIRouter(tags=["Enquiries"])


@router.post("/enquiries", status_code=201)
def send_enquiry(request: Request, db: Db, tasks: BackgroundTasks, data: EnquiryIn) -> EnquiryReceipt:
    ip = client_ip(request)
    enquiry_limit.check(ip)
    reference, saved_id = enquiries.receive(db, data, ip)
    if saved_id:
        tasks.add_task(enquiries.send_notice, saved_id)
    return EnquiryReceipt(reference=reference)

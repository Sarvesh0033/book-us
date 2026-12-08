import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, XCircle } from "lucide-react";
import { cancelPublicBookingPayment } from "../api/public";
import { bookingCancelledPageStyles as s } from "../assets/dummyStyles";

export default function BookingCancelledPage() {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get("booking_id");
  const slug = searchParams.get("slug");
  const [message, setMessage] = useState(
    "Payment was not completed. No booking was created.",
  );

  useEffect(() => {
    if (!bookingId) return;

    cancelPublicBookingPayment({ booking_id: bookingId })
      .then(({ data }) => {
        if (data?.message) setMessage(data.message);
      })
      .catch(() => {});
  }, [bookingId]);

  return (
    <div className={s.container}>
      <div className={s.card}>
        <div className={s.iconCircle}>
          <XCircle className={s.icon} />
        </div>
        <p className={s.statusLabel}>Payment Cancelled</p>
        <h1 className={s.heading}>Booking was not completed</h1>
        <p className={s.description}>{message}</p>

        <Link to={slug ? `/book/${slug}` : "/"} className={s.homeLink}>
          <ArrowLeft className={s.homeLinkIcon} />
          {slug ? "Try another slot" : "Go home"}
        </Link>
      </div>
    </div>
  );
}

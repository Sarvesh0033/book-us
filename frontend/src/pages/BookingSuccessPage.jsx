import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Calendar, CalendarDays, Check } from "lucide-react";
import { getBookingStatus } from "../api/public";
import { bookingSuccessPageStyles as s } from "../assets/dummyStyles";

export default function BookingSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const bookingId = searchParams.get("booking_id");
  const slug = searchParams.get("slug");
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadBooking = async () => {
      if (!sessionId && !bookingId) {
        setError("Booking identifier is missing");
        setLoading(false);
        return;
      }

      try {
        const { data } = await getBookingStatus({
          ...(sessionId ? { session_id: sessionId } : {}),
          ...(bookingId ? { booking_id: bookingId } : {}),
        });
        setBooking(data.booking || null);
      } catch (err) {
        setError(
          err.response?.data?.message || "Could not verify booking status",
        );
      } finally {
        setLoading(false);
      }
    };

    loadBooking();
  }, [sessionId, bookingId]);

  return (
    <div className={s.container}>
      <div className={s.card}>
        <div className={s.iconCircle}>
          <Check className={s.checkIcon} />
        </div>
        <p className={s.statusLabel}>
          {loading ? "Confirming..." : error ? "Attention" : "Confirmed"}
        </p>
        <h1 className={s.heading}>
          {loading
            ? "Verifying your booking"
            : error
              ? error
              : "Your appointment is booked!"}
        </h1>

        {booking && (
          <div className={s.bookingDetails}>
            <div className={s.serviceRow}>
              <CalendarDays className={s.calendarDaysIcon} />
              <span className={s.serviceName}>
                {booking.serviceId?.name || "Appointment"}
              </span>
            </div>
            <p className={s.detailText}>
              {booking.date} · {booking.startTime} - {booking.endTime}
            </p>
            <p className={s.statusText}>
              Status: {String(booking.status || "").replace("_", " ")}
            </p>
          </div>
        )}

        {booking?.customerCalendarUrl && (
          <a
            href={booking.customerCalendarUrl}
            target="_blank"
            rel="noreferrer"
            className={s.addToCalendarLink}
          >
            <Calendar className={s.calendarIcon} />
            Add to Google Calendar
          </a>
        )}

        <Link to={slug ? `/book/${slug}` : "/"} className={s.backLink}>
          <ArrowLeft className={s.backIcon} />
          {slug ? "Back to booking page" : "Return home"}
        </Link>
      </div>
    </div>
  );
}

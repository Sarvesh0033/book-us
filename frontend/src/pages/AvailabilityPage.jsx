import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  Info,
  Plus,
  Save,
  Sun,
  Trash2,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { getAvailability, saveAvailability } from "../api/availability";
import p7Image from "../assets/P7.png";
import { availabilityPageStyles as s } from "../assets/dummyStyles";

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const dayIcons = [
  Sun,
  CalendarDays,
  CalendarDays,
  CalendarDays,
  CalendarDays,
  CalendarDays,
  Sun,
];

const defaultSlot = { startTime: "09:00", endTime: "17:00" };

export default function AvailabilityPage() {
  const [availability, setAvailability] = useState([]);
  const [selectedDay, setSelectedDay] = useState(1);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (text, type = "success") => {
    setMessage(text);
    setToast({ text, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    let active = true;
    getAvailability()
      .then(({ data }) => {
        if (!active) return;
        const list = data.availability || [];
        setAvailability(list);
        const initialDay = list.find((item) => item.dayOfWeek === 1);
        setSlots(initialDay?.slots ? [...initialDay.slots] : []);
      })
      .catch((error) => {
        if (!active) return;
        showToast(
          error.response?.data?.message || "Could not load availability",
          "error",
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const currentDaySummary = availability.find(
    (item) => item.dayOfWeek === selectedDay,
  );

  const selectDay = (dayIndex) => {
    setSelectedDay(dayIndex);
    const daySummary = availability.find((item) => item.dayOfWeek === dayIndex);
    setSlots(daySummary?.slots ? [...daySummary.slots] : []);
  };

  const updateSlot = (index, field, value) => {
    let newSlot = { ...slots[index], [field]: value };

    if (newSlot.startTime >= newSlot.endTime) {
      if (field === "startTime") {
        const [h, m] = newSlot.startTime.split(":");
        let nextH = Math.min(23, parseInt(h, 10) + 1);
        newSlot.endTime = `${String(nextH).padStart(2, "0")}:${m}`;
      } else {
        const [h, m] = newSlot.endTime.split(":");
        let prevH = Math.max(0, parseInt(h, 10) - 1);
        newSlot.startTime = `${String(prevH).padStart(2, "0")}:${m}`;
      }
    }

    const isOverlapping = slots.some((slot, i) => {
      if (i === index) return false;
      return (
        slot.startTime < newSlot.endTime && newSlot.startTime < slot.endTime
      );
    });

    if (isOverlapping) {
      showToast(
        "Overlap detected: Time falls within an existing slot.",
        "error",
      );
      return;
    }

    setSlots((prev) =>
      prev.map((slot, slotIndex) => (slotIndex === index ? newSlot : slot)),
    );
  };

  const addSlot = () => {
    if (slots.length === 0) {
      setSlots([defaultSlot]);
      return;
    }

    const sorted = [...slots].sort((a, b) =>
      a.endTime.localeCompare(b.endTime),
    );
    const latest = sorted[sorted.length - 1];

    const [h, m] = latest.endTime.split(":");
    let startH = parseInt(h, 10);

    if (startH >= 23) {
      showToast("Cannot add slot: No more hours available.", "error");
      return;
    }
    let endH = startH + 1;

    const newStart = `${String(startH).padStart(2, "0")}:${m}`;
    const newEnd = `${String(endH).padStart(2, "0")}:${m}`;

    setSlots((prev) => [...prev, { startTime: newStart, endTime: newEnd }]);
  };

  const removeSlot = (index) => {
    setSlots((prev) => prev.filter((_, slotIndex) => slotIndex !== index));
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage("");

    try {
      const { data } = await saveAvailability({
        dayOfWeek: selectedDay,
        slots,
      });
      setAvailability((prev) => {
        const withoutDay = prev.filter(
          (item) => item.dayOfWeek !== selectedDay,
        );
        return [...withoutDay, data.availability].sort(
          (a, b) => a.dayOfWeek - b.dayOfWeek,
        );
      });
      showToast("Availability saved");
    } catch (error) {
      showToast(
        error.response?.data?.message || "Could not save availability",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (time24) => {
    if (!time24) return "";
    const [h, m] = time24.split(":");
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${String(displayHour).padStart(2, "0")}:${m} ${ampm}`;
  };

  return (
    <AppLayout>
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.type === "error"
              ? "bg-rose-600 text-white"
              : "bg-slate-900 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className={s.mainGrid}>
        {/* LEFT: Day selector */}
        <section>
          <div className={s.leftTopArea}>
            <div>
              <p className={s.availabilityLabel}>Availability</p>
              <h1 className={s.mainHeading}>
                Set your weekly
                <span className={s.gradientText}>hours.</span>
              </h1>
              <p className={s.subText}>
                Choose the days and time windows when clients can book
                appointments with you.
              </p>
            </div>
            <div className={s.illustrationContainer}>
              <img
                src={p7Image}
                alt="Availability"
                className={s.illustrationImg}
              />
            </div>
          </div>

          <div className={s.dayListContainer}>
            {days.map((dayName, dayIndex) => {
              const Icon = dayIcons[dayIndex];
              const dayData = availability.find(
                (item) => item.dayOfWeek === dayIndex,
              );
              const isConfigured = (dayData?.slots?.length || 0) > 0;
              const isSelected = selectedDay === dayIndex;

              return (
                <button
                  key={dayName}
                  type="button"
                  onClick={() => selectDay(dayIndex)}
                  className={
                    isSelected ? s.dayButtonActive : s.dayButtonInactive
                  }
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={
                        isSelected
                          ? s.dayIconContainerActive
                          : s.dayIconContainerInactive
                      }
                    >
                      <Icon className={s.dayIcon} />
                    </div>
                    <div>
                      <p
                        className={
                          isSelected ? s.dayLabelActive : s.dayLabelInactive
                        }
                      >
                        {dayName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {isConfigured
                          ? dayData.slots
                              .map(
                                (slot) =>
                                  `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`,
                              )
                              .join(", ")
                          : "Unavailable"}
                      </p>
                    </div>
                  </div>

                  {isConfigured ? (
                    <span className={s.dayCheckActiveContainer}>
                      <Check className={s.dayCheckActiveIcon} />
                    </span>
                  ) : (
                    <span className={s.dayCheckInactiveCircle} />
                  )}
                </button>
              );
            })}
          </div>

          <div className={s.infoBox}>
            <Info className={s.infoBoxIcon} />
            <p className={s.infoBoxText}>
              <strong className={s.infoBoxStrong}>Tip:</strong> Leave a day
              empty and click Save to mark yourself unavailable on that day.
            </p>
          </div>
        </section>

        {/* RIGHT: Time slots */}
        <section className={s.rightSection}>
          <div className={s.rightTopBar}>
            <div className={s.rightTopLeft}>
              <div className={s.rightTopIconContainer}>
                <CalendarDays className={s.rightTopCalendarIcon} />
              </div>
              <div>
                <h2 className={s.rightDayName}>{days[selectedDay]}</h2>
                <p className={s.rightSummaryText}>
                  {currentDaySummary?.slots?.length || 0} saved time{" "}
                  {currentDaySummary?.slots?.length === 1
                    ? "window"
                    : "windows"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addSlot}
              className={s.addWindowButton}
            >
              <Plus className={s.addWindowIcon} />
              Add window
            </button>
          </div>

          <div className={s.slotsContainer}>
            {slots.map((slot, index) => (
              <div key={`${index}-${slot.startTime}`} className={s.slotCard}>
                <div className={s.slotGrid}>
                  <label className={s.slotLabel}>
                    Start
                    <div className={s.timeInputContainer}>
                      <Clock className={s.timeInputClockIcon} />
                      <input
                        type="time"
                        value={slot.startTime}
                        onChange={(event) =>
                          updateSlot(index, "startTime", event.target.value)
                        }
                        className={s.timeInput}
                      />
                    </div>
                  </label>

                  <label className={s.slotLabel}>
                    End
                    <div className={s.timeInputContainer}>
                      <Clock className={s.timeInputClockIcon} />
                      <input
                        type="time"
                        value={slot.endTime}
                        onChange={(event) =>
                          updateSlot(index, "endTime", event.target.value)
                        }
                        className={s.timeInput}
                      />
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => removeSlot(index)}
                    className={s.removeSlotButton}
                  >
                    <Trash2 className={s.removeSlotIcon} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button type="button" onClick={addSlot} className={s.dashedAddButton}>
            <Plus className={s.dashedAddIcon} />
            Add another time window
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleSave}
            className={s.saveButton}
          >
            <Save className={s.saveIcon} />
            {loading ? "Saving..." : "Save availability"}
          </button>

          {message && <p className={s.message}>{message}</p>}
        </section>
      </div>
    </AppLayout>
  );
}

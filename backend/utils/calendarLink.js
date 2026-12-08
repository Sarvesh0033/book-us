const formatCalendarStamp = (date, time) => {
  const cleanDate = String(date || '').replace(/-/g, '');
  const cleanTime = String(time || '00:00').replace(/:/g, '').padEnd(4, '0');
  return `${cleanDate}T${cleanTime}00`;
};

export const buildCustomerCalendarUrl = ({ business, service, booking }) => {
  if (!booking?.date || !booking?.startTime || !booking?.endTime) {
    return '';
  }

  const businessName = business?.businessName || business?.name || 'BookUs';
  const serviceName = service?.name || 'Appointment';
  const start = formatCalendarStamp(booking.date, booking.startTime);
  const end = formatCalendarStamp(booking.date, booking.endTime);

  const details = [
    `Provider: ${businessName}`,
    `Service: ${serviceName}`,
    booking.notes ? `Notes: ${booking.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${serviceName} with ${businessName}`,
    dates: `${start}/${end}`,
    details,
  });

  if (business?.timezone) {
    params.set('ctz', business.timezone);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

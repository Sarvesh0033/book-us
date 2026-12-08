import Availability from '../models/Availability.js';
import { timesOverlap } from '../utils/overlap.js';

export const getAvailability = async (req, res) => {
  try {
    const availability = await Availability.find({ userId: req.user.id }).sort({ dayOfWeek: 1 });
    res.json({ availability });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const saveAvailability = async (req, res) => {
  try {
    const dayOfWeek = Number(req.body.dayOfWeek);
    const slots = Array.isArray(req.body.slots) ? req.body.slots : [];

    if (Number.isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return res.status(400).json({ message: 'Valid dayOfWeek (0-6) is required' });
    }

    const cleanedSlots = slots
      .filter((slot) => slot?.startTime && slot?.endTime)
      .map((slot) => ({
        startTime: String(slot.startTime),
        endTime: String(slot.endTime),
      }))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    for (let i = 0; i < cleanedSlots.length; i += 1) {
      const current = cleanedSlots[i];
      if (current.startTime >= current.endTime) {
        return res.status(400).json({ message: 'Each slot start time must be before end time' });
      }
      for (let j = i + 1; j < cleanedSlots.length; j += 1) {
        if (timesOverlap(current.startTime, current.endTime, cleanedSlots[j].startTime, cleanedSlots[j].endTime)) {
          return res.status(400).json({ message: 'Time slots cannot overlap' });
        }
      }
    }

    const availability = await Availability.findOneAndUpdate(
      { userId: req.user.id, dayOfWeek },
      { userId: req.user.id, dayOfWeek, slots: cleanedSlots },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: 'Availability saved', availability });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

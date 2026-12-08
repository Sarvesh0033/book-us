import Service from '../models/Service.js';

export const listServices = async (req, res) => {
  try {
    const services = await Service.find({
      userId: req.user.id,
      isDeleted: { $ne: true },
    }).sort({ createdAt: -1 });

    res.json({ services });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const createService = async (req, res) => {
  try {
    const { name, duration, price, description, icon, isActive } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Service name is required' });
    }

    const numericDuration = Number(duration || 30);
    const numericPrice = Number(price || 0);

    if (Number.isNaN(numericDuration) || numericDuration < 5) {
      return res.status(400).json({ message: 'Duration must be at least 5 minutes' });
    }

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'Price cannot be negative' });
    }

    const service = await Service.create({
      userId: req.user.id,
      name: String(name).trim(),
      duration: numericDuration,
      price: numericPrice,
      description: String(description || '').trim(),
      icon: icon || 'C1.png',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({ message: 'Service created', service });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateService = async (req, res) => {
  try {
    const updates = {};
    const allowedFields = ['name', 'duration', 'price', 'description', 'isActive', 'icon'];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, isDeleted: { $ne: true } },
      updates,
      { new: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.json({ message: 'Service updated', service });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteService = async (req, res) => {
  try {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, isDeleted: { $ne: true } },
      { isDeleted: true, isActive: false },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.json({ message: 'Service deleted', serviceId: service._id });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const mongoose = require('mongoose');

class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateObjectId = (id, label = 'Resource') => {
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid ${label} ID format: '${id}'`, 400);
  }
};

const generateTicketCode = (eventCode = 'EVT') => {
  const prefix = (eventCode || 'EVT').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase() || 'EVT';
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `MOH-${prefix}-${ts}${rand}`;
};

const generateCertificateCode = (eventCode = 'EVT') => {
  const prefix = (eventCode || 'EVT').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase() || 'EVT';
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `CERT-${prefix}-${new Date().getFullYear()}-${rand}`;
};

module.exports = {
  AppError,
  isValidObjectId,
  validateObjectId,
  generateTicketCode,
  generateCertificateCode,
};

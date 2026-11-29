import { body } from 'express-validator';

export const updateCoachValidator = [
  body('fullName').optional().trim()
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters.'),
  body('mobileNumber').optional().trim(),
  body('academyName').optional().trim(),
  body('city').optional().trim(),
  body('coachingExperience').optional()
    .isInt({ min: 0, max: 60 }).withMessage('Experience must be between 0 and 60 years.'),
  body('coachingSpecialization').optional().trim(),
];

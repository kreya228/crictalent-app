import { body } from 'express-validator';

export const updatePlayerValidator = [
  body('fullName').optional().trim()
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters.'),
  body('mobileNumber').optional().trim(),
  body('age').optional()
    .isInt({ min: 10, max: 60 }).withMessage('Age must be between 10 and 60.'),
  body('city').optional().trim(),
  body('playerRole').optional().trim(),
  body('battingStyle').optional().trim(),
  body('bowlingStyle').optional().trim(),
  body('experienceYears').optional()
    .isInt({ min: 0, max: 50 }).withMessage('Experience must be between 0 and 50 years.'),
  body('academyName').optional().trim(),
  body('awards').optional().isArray().withMessage('Awards must be an array.'),
  body('achievements').optional().isArray().withMessage('Achievements must be an array.'),
];

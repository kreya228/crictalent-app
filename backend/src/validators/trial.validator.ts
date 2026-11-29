import { body } from 'express-validator';

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const trialValidator = [
  body('trialName').trim().notEmpty().withMessage('Trial name is required.'),
  body('academyName').trim().notEmpty().withMessage('Academy name is required.'),
  body('description').trim().notEmpty().withMessage('Description is required.'),
  body('location').trim().notEmpty().withMessage('Location is required.'),

  body('trialDate')
    .notEmpty().withMessage('Trial date is required.')
    .custom((v) => isValidDate(v)).withMessage('Trial date must be in YYYY-MM-DD format.'),

  body('applicationDeadline')
    .notEmpty().withMessage('Application deadline is required.')
    .custom((v) => isValidDate(v)).withMessage('Deadline must be in YYYY-MM-DD format.'),

  body('reportingTime').trim().notEmpty().withMessage('Reporting time is required.'),

  body('minAge')
    .isInt({ min: 1, max: 100 }).withMessage('Minimum age must be between 1 and 100.'),
  body('maxAge')
    .isInt({ min: 1, max: 100 }).withMessage('Maximum age must be between 1 and 100.'),

  body('requiredRole').trim().notEmpty().withMessage('Required role is required.'),
  body('eligibilityCriteria').trim().notEmpty().withMessage('Eligibility criteria is required.'),
  body('contactInformation').trim().notEmpty().withMessage('Contact information is required.'),
];

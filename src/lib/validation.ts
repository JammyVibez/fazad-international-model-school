import type { AdmissionPayload, ContactPayload } from '../types';
import { isValidEmail, isValidPhone } from './utils';

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function validateAdmission(values: AdmissionPayload): FieldErrors<AdmissionPayload> {
  const errors: FieldErrors<AdmissionPayload> = {};
  if (values.student_name.trim().length < 2) errors.student_name = 'Enter the student’s full name.';
  if (!values.date_of_birth) {
    errors.date_of_birth = 'Select the student’s date of birth.';
  } else {
    const dob = new Date(`${values.date_of_birth}T00:00:00`);
    const today = new Date();
    if (Number.isNaN(dob.getTime())) errors.date_of_birth = 'Enter a valid date of birth.';
    else if (dob > today) errors.date_of_birth = 'Date of birth cannot be in the future.';
    else {
      const age = (today.getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      if (age > 25) errors.date_of_birth = 'Please check the date of birth.';
      if (age < 1) errors.date_of_birth = 'The student must be at least one year old.';
    }
  }
  if (!values.gender) errors.gender = 'Select the student’s gender.';
  if (!values.class_applying) errors.class_applying = 'Select the class you are applying for.';
  if (values.parent_name.trim().length < 2) errors.parent_name = 'Enter the parent or guardian’s full name.';
  if (!isValidPhone(values.phone)) errors.phone = 'Enter a valid phone number (for example 08086511682).';
  if (!isValidEmail(values.email)) errors.email = 'Enter a valid email address.';
  if (values.additional_info.length > 2000) errors.additional_info = 'Please keep this under 2000 characters.';
  return errors;
}

export function validateContact(values: ContactPayload): FieldErrors<ContactPayload> {
  const errors: FieldErrors<ContactPayload> = {};
  if (values.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (!isValidEmail(values.email)) errors.email = 'Enter a valid email address.';
  if (values.phone && !isValidPhone(values.phone)) errors.phone = 'Enter a valid phone number or leave it blank.';
  if (values.subject.trim().length < 2) errors.subject = 'Enter a subject.';
  if (values.message.trim().length < 10) errors.message = 'Please write a message of at least 10 characters.';
  if (values.message.length > 3000) errors.message = 'Please keep your message under 3000 characters.';
  return errors;
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}

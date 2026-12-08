import mongoose from 'mongoose';
import { USER_LIMITS, SETTINGS_OPTIONS, DEFAULT_SETTINGS } from '../utils/constants.js';

/** Пароль у відкритому вигляді НЕ зберігається – лише bcrypt-хеш. */
const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: USER_LIMITS.EMAIL_MAX,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: USER_LIMITS.USERNAME_MIN,
      maxlength: USER_LIMITS.USERNAME_MAX,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    settings: {
      language: { type: String, enum: SETTINGS_OPTIONS.language, default: DEFAULT_SETTINGS.language },
      theme: { type: String, enum: SETTINGS_OPTIONS.theme, default: DEFAULT_SETTINGS.theme },
      accentColor: { type: String, enum: SETTINGS_OPTIONS.accentColor, default: DEFAULT_SETTINGS.accentColor },
      fontSize: { type: String, enum: SETTINGS_OPTIONS.fontSize, default: DEFAULT_SETTINGS.fontSize },
    },
  },
  {
    timestamps: true,
  },
);

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);

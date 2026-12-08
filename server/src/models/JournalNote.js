import mongoose from 'mongoose';
import { NOTE_MAX } from '../utils/constants.js';

const journalNoteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'MediaItem', required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: NOTE_MAX },
  },
  { timestamps: true },
);

journalNoteSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    ret.userId = ret.userId.toString();
    ret.mediaId = ret.mediaId.toString();
    return ret;
  },
});

export const JournalNote = mongoose.model('JournalNote', journalNoteSchema);

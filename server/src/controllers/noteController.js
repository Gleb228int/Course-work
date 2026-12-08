import mongoose from 'mongoose';
import { JournalNote } from '../models/JournalNote.js';
import { MediaItem } from '../models/MediaItem.js';
import { httpError } from '../utils/httpError.js';
import { findOwnItem } from '../utils/ownership.js';
import { NOTE_MAX } from '../utils/constants.js';

function validateNoteText(text) {
  if (typeof text !== 'string' || text.trim() === '') return 'note_required';
  if (text.trim().length > NOTE_MAX) return 'note_too_long';
  return null;
}

async function findOwnNote(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(404, 'note_not_found', 'Нотатку не знайдено');
  }
  const note = await JournalNote.findOne({ _id: id, userId });
  if (!note) {
    throw httpError(404, 'note_not_found', 'Нотатку не знайдено');
  }
  return note;
}

/**
 * Нова нотатка теж вважається взаємодією: оновлюємо updatedAt, щоб запис піднявся в блоці
 * «Продовжити».
 */
async function touchMediaItem(mediaId) {
  await MediaItem.updateOne({ _id: mediaId }, { $set: { updatedAt: new Date() } }, { timestamps: false });
}

export async function listNotes(req, res, next) {
  try {
    const item = await findOwnItem(req.query.mediaId, req.user.id);
    const notes = await JournalNote.find({ mediaId: item._id, userId: req.user.id }).sort({ createdAt: -1, _id: -1 });
    res.json({ notes });
  } catch (error) {
    next(error);
  }
}

export async function createNote(req, res, next) {
  try {
    const item = await findOwnItem(req.body.mediaId, req.user.id);
    const errorCode = validateNoteText(req.body.text);
    if (errorCode) {
      return next(httpError(400, errorCode, 'Некоректний текст нотатки'));
    }

    const note = await JournalNote.create({ userId: req.user.id, mediaId: item._id, text: req.body.text.trim() });
    await touchMediaItem(item._id);
    res.status(201).json({ note });
  } catch (error) {
    next(error);
  }
}

export async function updateNote(req, res, next) {
  try {
    const note = await findOwnNote(req.params.id, req.user.id);
    const errorCode = validateNoteText(req.body.text);
    if (errorCode) {
      return next(httpError(400, errorCode, 'Некоректний текст нотатки'));
    }

    note.text = req.body.text.trim();
    await note.save();
    res.json({ note });
  } catch (error) {
    next(error);
  }
}

export async function deleteNote(req, res, next) {
  try {
    const note = await findOwnNote(req.params.id, req.user.id);
    await note.deleteOne();
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

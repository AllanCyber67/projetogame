import {RoomBook} from './room-book.js';
export const ROOM_STORAGE_KEY='xadrez-room-book-v1';
export function loadSavedBook(storage){try{const json=storage.getItem(ROOM_STORAGE_KEY);return json?RoomBook.import(json):null;}catch{return null;}}
export function saveRoomBook(book,storage){const validated=new RoomBook(book.floors,book.mode,book.startRoomId),json=validated.export();storage.setItem(ROOM_STORAGE_KEY,json);return validated;}

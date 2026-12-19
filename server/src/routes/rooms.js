import { Router } from 'express';
import { createRoom, joinRoom, leaveRoom, markRoomConnected } from '../controllers/roomController.js';

const router = Router();

router.post('/create', createRoom);
router.post('/join', joinRoom);
router.post('/connected', markRoomConnected);
router.post('/leave', leaveRoom);

export default router;
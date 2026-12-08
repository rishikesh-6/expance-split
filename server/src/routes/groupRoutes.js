import express from 'express';
import {
  createGroup,
  getMyGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  addMember,
  joinByInviteCode,
  leaveGroup,
  removeMember,
} from '../controllers/groupController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getMyGroups)
  .post(createGroup);

router.post('/join/:inviteCode', joinByInviteCode);

router.route('/:id')
  .get(getGroupById)
  .put(updateGroup)
  .delete(deleteGroup);

router.post('/:id/members', addMember);
router.delete('/:id/members/:memberId', removeMember);
router.post('/:id/leave', leaveGroup);

export default router;

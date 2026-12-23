const router = require('express').Router();
const Post = require('../models/Post');

router.use(require('../middleware/auth'));

const load = (id) => Post.findById(id).populate('user', 'name').populate('comments.user', 'name');
const same = (a, b) => String(a) === String(b);
const text = (v) => (typeof v === 'string' ? v.trim() : '');

// the shape the frontend receives; "liked" depends on who is asking
const shape = (p, me) => ({
  _id: p._id,
  text: p.text,
  author: { _id: p.user?._id, name: p.user?.name || 'Deleted user' },
  likeCount: p.likes.length,
  liked: p.likes.some((id) => same(id, me)),
  comments: p.comments.map((c) => ({ _id: c._id, text: c.text, author: c.user?.name || 'Deleted user', createdAt: c.createdAt })),
  createdAt: p.createdAt,
});

// tells every connected browser that something changed (real time updates)
const announce = (req, type, postId) => req.app.get('broadcast')({ type, postId });

router.get('/', async (req, res) => {
  const posts = await Post.find().sort('-createdAt').limit(50).populate('user', 'name').populate('comments.user', 'name');
  res.json(posts.map((p) => shape(p, req.userId)));
});

router.get('/:id', async (req, res) => {
  const post = await load(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json(shape(post, req.userId));
});

router.post('/', async (req, res) => {
  if (!text(req.body?.text)) return res.status(400).json({ message: 'Post text is required' });
  const created = await Post.create({ user: req.userId, text: req.body.text });
  announce(req, 'new', created.id);
  res.status(201).json(shape(await load(created._id), req.userId));
});

router.delete('/:id', async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (!same(post.user, req.userId)) return res.status(403).json({ message: 'You can only delete your own posts' });
  await post.deleteOne();
  announce(req, 'delete', post.id);
  res.json({ message: 'Post deleted' });
});

router.post('/:id/like', async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const liked = post.likes.some((id) => same(id, req.userId));
  await Post.updateOne({ _id: post._id }, liked ? { $pull: { likes: req.userId } } : { $addToSet: { likes: req.userId } });
  announce(req, 'update', post.id);
  res.json(shape(await load(post._id), req.userId));
});

router.post('/:id/comments', async (req, res) => {
  if (!text(req.body?.text)) return res.status(400).json({ message: 'Comment text is required' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  post.comments.push({ user: req.userId, text: req.body.text });
  await post.save();
  announce(req, 'update', post.id);
  res.status(201).json(shape(await load(post._id), req.userId));
});

module.exports = router;

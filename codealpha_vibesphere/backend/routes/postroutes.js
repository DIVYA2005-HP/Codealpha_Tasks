const router = require("express").Router();
const Post = require("../models/posts");
const auth = require("../middleware/authMiddleware");

// Create Post
router.post("/", auth, async (req, res) => {
  const post = new Post({
    user: req.user.id,
    content: req.body.content
  });
  await post.save();
  res.json(post);
});

// Get All Posts
router.get("/", async (req, res) => {
  const posts = await Post.find().populate("user", "username");
  res.json(posts);
});

// Like Post
router.put("/like/:id", auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  post.likes.push(req.user.id);
  await post.save();
  res.json("Post Liked");
});

module.exports = router;
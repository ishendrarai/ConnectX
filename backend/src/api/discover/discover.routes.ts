import { Router, Request, Response } from 'express'
import { authenticate } from '../../middleware/auth.middleware'
import { PostModel } from '../posts/post.model'
import { UserModel } from '../auth/auth.model'

const router = Router()

router.use(authenticate)

// GET /api/v1/trending
router.get('/trending', async (_req: Request, res: Response) => {
  // Aggregate trending hashtags from post content over last 7 days
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const results = await PostModel.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $project: {
        tags: {
          $regexFindAll: {
            input: '$content',
            regex: /#[a-zA-Z0-9_]+/g,
          },
        },
        likes: 1,
      },
    },
    { $unwind: '$tags' },
    {
      $group: {
        _id: '$tags.match',
        postCount: { $sum: 1 },
        totalLikes: { $sum: '$likes' },
      },
    },
    { $sort: { postCount: -1, totalLikes: -1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        topic: '$_id',
        postCount: 1,
        category: 'TRENDING',
      },
    },
  ])

  // Fallback static trending if no data yet
  const trending =
    results.length > 0
      ? results.map((r) => ({
          category: r.category,
          topic: r.topic,
          postCount: `${r.postCount >= 1000 ? (r.postCount / 1000).toFixed(1) + 'k' : r.postCount} posts`,
        }))
      : [
          { category: 'TECHNOLOGY', topic: '#ReactConf2024',   postCount: '15.4k posts' },
          { category: 'DESIGN',     topic: 'Minimalist UI',    postCount: '8.2k posts'  },
          { category: 'DEVELOPMENT',topic: 'TailwindCSS',      postCount: '22.1k posts' },
          { category: 'CAREER',     topic: 'RemoteWork',       postCount: '5.3k posts'  },
          { category: 'AI',         topic: '#GenerativeDesign',postCount: '11.7k posts' },
        ]

  res.json({ success: true, data: { trending } })
})

// GET /api/v1/search?q=term
router.get('/search', async (req: Request, res: Response) => {
  const q = (req.query.q as string | undefined)?.trim()
  if (!q || q.length < 2) {
    res.json({ success: true, data: { posts: [], users: [] } })
    return
  }

  const regex = new RegExp(q, 'i')

  const [posts, users] = await Promise.all([
    PostModel.find({ content: regex })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('author', 'name username avatar'),
    UserModel.find({
      $or: [{ name: regex }, { username: regex }, { bio: regex }],
    })
      .limit(10)
      .select('-password'),
  ])

  res.json({ success: true, data: { posts, users } })
})

export default router

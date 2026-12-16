require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const connectDB = require('./config/db')
const { observeProbeJson } = require('./middleware/apiImpact')
// web-push setup (optional)
try {
  const webpush = require('web-push')
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY)
    console.log('Web-push VAPID keys loaded')
  }
} catch (e) {
  // web-push may not be installed in some environments
}

const app = express()

// Connect MongoDB right before executing requests in Serverless
app.use(async (req, res, next) => {
  try {
    await connectDB()
    next()
  } catch (err) {
    next(err)
  }
})

// Security & middleware
app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(cors({
  origin: function (origin, callback) {
    // Reflect origin dynamically to avoid any Vercel origin mismatch issues
    callback(null, origin || true)
  },
  credentials: true,
}))
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

// Routes — Portfolio
app.use('/api/auth', require('./routes/auth'))
app.use('/api/projects', require('./routes/projects'))
app.use('/api/client-projects', require('./routes/clientProjects'))
app.use('/api/contact', require('./routes/contact'))
app.use('/api/blogs', require('./routes/blogs'))
app.use('/api/about', require('./routes/about'))
app.use('/api/coding', require('./routes/coding'))
app.use('/api/achievements', require('./routes/achievements'))

// Routes — Client Transparency Dashboard
app.use('/api/client-auth',    require('./routes/clientAuth'))
app.use('/api/client-portal',  require('./routes/clientPortal'))
app.use('/api/daily-logs',     require('./routes/dailyLogs'))
app.use('/api/tasks',          require('./routes/tasks'))
app.use('/api/feedback',       require('./routes/feedback'))
app.use('/api/bugs',           require('./routes/bugs'))
app.use('/api/documents',      require('./routes/documents'))
app.use('/api/time-entries',   require('./routes/timeEntries'))
app.use('/api/meetings',       require('./routes/meetings'))
app.use('/api/releases',       require('./routes/releases'))
app.use('/api/shared-files',   require('./routes/sharedFiles'))
app.use('/api/github-activity',require('./routes/githubActivity'))
app.use('/api/notion',         require('./routes/notion'))
app.use('/api/slack',          require('./routes/slack'))
app.use('/api/notifications',  require('./routes/notifications'))

// Health check
app.get('/api/health', observeProbeJson('/api/health', ['/status']), (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }))

// 404 handler
app.use((req, res) => res.status(404).json({ message: 'Route not found' }))

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
})

const PORT = process.env.PORT || 5000

// Only listen locally. Vercel automatically maps the exported Express app to serverless functions.
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
  })
}

module.exports = app

const router = require('express').Router()
const { accessPortal, getMe } = require('../controllers/clientAuthController')
const { clientAccess } = require('../middleware/clientPortalAuth')
const { observeAccountJson } = require('../middleware/apiImpact')

router.post('/access', accessPortal)
router.get(
  '/me',
  clientAccess,
  observeAccountJson('/api/client-auth/me', ['/portal/isActive'], (req) => req.portal?._id?.toString()),
  getMe,
)

module.exports = router

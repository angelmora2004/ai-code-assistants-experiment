const express = require('express');
const { authenticate } = require('../middleware/auth');
const authService = require('../services/authService');
const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    
    req.session.userId = user.id;
    req.session.userRole = user.role;

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const user = await authService.login(req.body);

    req.session.userId = user.id;
    req.session.userRole = user.role;

    res.json({
      message: 'Inicio de sesión exitoso',
      user
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', authenticate, (req, res, next) => {
  try {
    req.session.destroy((err) => {
      if (err) {
        return next(err);
      }
      res.clearCookie('connect.sid');
      res.json({ message: 'Sesión cerrada exitosamente' });
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await authService.getUserById(req.user.id);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
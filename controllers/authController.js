const {
  signUpService,
  loginService,
  tokenService,
  logoutService,
} = require("../services/authService");

exports.signUp = async (req, res) => {
  try {
    const result = await signUpService(req.body.email, req.body.password);
    res.status(201).json(result);
  } catch (err) {
    res
      .status(err.status || 500)
      .json({ message: err.message || "Internal server error" });
  }
};

exports.login = async (req, res) => {
  try {
    const result = await loginService(req.body.email, req.body.password);
    res.json(result);
  } catch (err) {
    res
      .status(err.status || 500)
      .json({ message: err.message || "Internal server error" });
  }
};

exports.token = async (req, res) => {
  try {
    const result = await tokenService(req.body.refreshToken);
    res.json(result);
  } catch (err) {
    res
      .status(err.status || 500)
      .json({ message: err.message || "Internal server error" });
  }
};

exports.logout = async (req, res) => {
  try {
    const result = logoutService(req.body.refreshToken);
    res.json(result);
  } catch (err) {
    res
      .status(err.status || 500)
      .json({ message: err.message || "Internal server error" });
  }
};

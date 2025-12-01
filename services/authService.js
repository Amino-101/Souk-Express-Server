const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const validator = require("validator");
const User = require("../models/User");

const refreshTokens = [];

// Generate Access Token
function generateAccessToken(user) {
  return jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: "1h" });
}

async function signUpService(email, password) {
  if (!email || !password) {
    throw { status: 400, message: "Email and password are required" };
  }

  if (!validator.isEmail(email)) {
    throw { status: 400, message: "Invalid email format" };
  }

  if (
    !validator.isStrongPassword(password, {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    })
  ) {
    throw {
      status: 400,
      message:
        "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol",
    };
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw { status: 409, message: "Email already registered" };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({ email, password: hashedPassword });
  await newUser.save();

  return { message: "User registered successfully" };
}

async function loginService(email, password) {
  if (!email || !password) {
    throw { status: 400, message: "Email and password are required" };
  }

  if (!validator.isEmail(email)) {
    throw { status: 400, message: "Invalid email format" };
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw { status: 400, message: "Invalid email or password" };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw { status: 403, message: "Invalid email or password" };
  }

  const accessToken = generateAccessToken({
    id: user._id,
    email: user.email,
  });
  const refreshToken = jwt.sign(
    { id: user._id, email: user.email },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: "7d" }
  );

  refreshTokens.push(refreshToken);

  return { accessToken, refreshToken };
}

function tokenService(refreshToken) {
  if (!refreshToken) {
    throw { status: 401, message: "Refresh token required" };
  }

  if (!refreshTokens.includes(refreshToken)) {
    throw { status: 403, message: "Invalid refresh token" };
  }

  return new Promise((resolve, reject) => {
    jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET, (err, user) => {
      if (err) {
        reject({ status: 403, message: "Invalid or expired token" });
      }
      const accessToken = generateAccessToken({
        id: user.id,
        email: user.email,
      });
      resolve({ accessToken });
    });
  });
}

function logoutService(refreshToken) {
  if (!refreshToken) {
    throw { status: 400, message: "Refresh token is required." };
  }

  const index = refreshTokens.indexOf(refreshToken);
  if (index === -1) {
    throw { status: 403, message: "Invalid refresh token." };
  }

  refreshTokens.splice(index, 1);
  return { message: "Logout successful." };
}

module.exports = {
  signUpService,
  loginService,
  tokenService,
  logoutService,
};

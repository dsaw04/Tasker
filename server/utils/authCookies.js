const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000;
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

//Browsers only remove a cookie if it is cleared with the options it was set with.
export const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "None",
});

/**
 * Sets the cookies that keep a user logged in.
 */
export const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("accessToken", accessToken, {
    ...getCookieOptions(),
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  res.cookie("refreshToken", refreshToken, {
    ...getCookieOptions(),
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
};

/**
 * Removes the cookies that keep a user logged in.
 */
export const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", getCookieOptions());
  res.clearCookie("refreshToken", getCookieOptions());
};

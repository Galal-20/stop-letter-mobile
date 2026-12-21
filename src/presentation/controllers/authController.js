/**
 * Sign in, sign out and the show-password toggle.
 */

import { $, on, setText } from "../dom.js";
import { describeFailure } from "../messages.js";

export function createAuthController({ services }) {
  const { auth } = services;

  async function submit(event) {
    event.preventDefault();
    setText($("loginErr"), "");
    $("loginBtn").disabled = true;
    setText($("loginBtn"), "جاري الدخول...");
    try {
      await auth.signIn($("email").value.trim(), $("pass").value);
    } catch (err) {
      setText($("loginErr"), describeFailure(err, "signIn"));
    }
    $("loginBtn").disabled = false;
    setText($("loginBtn"), "تسجيل الدخول");
  }

  function togglePassword() {
    const input = $("pass");
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    setText($("togglePass"), hidden ? "إخفاء" : "إظهار");
  }

  function bind() {
    on($("loginForm"), "submit", submit);
    on($("togglePass"), "click", togglePassword);
    on($("logoutBtn"), "click", () => auth.signOut());
  }

  return { bind };
}

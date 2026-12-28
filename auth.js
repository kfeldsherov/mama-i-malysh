
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";

const SUPABASE_URL = "https://elvqdoudqwflouslwraj.supabase.co";
const SUPABASE_KEY = "sb_publishable_Hxtn9g-b4iDnddrjOYrRCg_al7n9g2L";

const APP_URL = window.location.origin + window.location.pathname;

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

const $ = id => document.getElementById(id);

function message(text, error = false) {
  const el = $("authMessage");
  if (!el) return;
  el.textContent = text;
  el.style.color = error ? "#a46c63" : "#64856a";
}

function showMode(mode) {
  document.querySelectorAll("[data-auth-form]").forEach(el => {
    el.classList.toggle("hidden", el.dataset.authForm !== mode);
  });

  document.querySelectorAll("[data-auth-mode]").forEach(el => {
    el.classList.toggle("active", el.dataset.authMode === mode);
  });

  message("");
}

function showApplication(session) {
  const auth = $("authPanel");
  const main = $("appMain");
  const nav = $("appNav");

  if (auth) auth.classList.add("hidden");
  if (main) main.classList.remove("hidden");
  if (nav) nav.classList.remove("hidden");

  const user = session?.user;
  const name = user?.user_metadata?.name || user?.email || "Пользователь";

  const account = $("accountInfo");
  if (account) account.textContent = name;
}

function showAuthorization() {
  const auth = $("authPanel");
  const main = $("appMain");
  const nav = $("appNav");

  if (auth) auth.classList.remove("hidden");
  if (main) main.classList.add("hidden");
  if (nav) nav.classList.add("hidden");

  showMode("login");
}

async function register(event) {
  event.preventDefault();

  const name = $("regName").value.trim();
  const email = $("regEmail").value.trim();
  const password = $("regPassword").value;
  const repeat = $("regRepeat").value;

  if (!name) return message("Укажи своё имя.", true);
  if (password.length < 8) return message("Пароль должен содержать не менее 8 символов.", true);
  if (password !== repeat) return message("Пароли не совпадают.", true);

  message("Создаём аккаунт...");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: APP_URL,
      data: { name }
    }
  });

  if (error) return message(error.message, true);

  if (data.session) {
    showApplication(data.session);
    message("Аккаунт создан.");
  } else {
    message("Письмо для подтверждения отправлено на " + email + ". Перейди по ссылке из письма, чтобы завершить регистрацию.");
  }
}

async function login(event) {
  event.preventDefault();

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  message("Выполняется вход...");

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) return message("Не удалось войти. Проверь email и пароль.", true);

  showApplication(data.session);
}

async function sendReset(event) {
  event.preventDefault();

  const email = $("resetEmail").value.trim();

  message("Отправляем письмо...");

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: APP_URL
  });

  if (error) return message(error.message, true);

  message("Если аккаунт с таким адресом существует, письмо со ссылкой для восстановления отправлено.");
}

async function changePassword(event) {
  event.preventDefault();

  const password = $("newPassword").value;
  const repeat = $("newPasswordRepeat").value;

  if (password.length < 8) return message("Пароль должен содержать не менее 8 символов.", true);
  if (password !== repeat) return message("Пароли не совпадают.", true);

  message("Сохраняем новый пароль...");

  const { error } = await supabase.auth.updateUser({
    password
  });

  if (error) return message(error.message, true);

  message("Пароль успешно изменён.");

  const { data } = await supabase.auth.getSession();
  if (data.session) showApplication(data.session);
}

async function logout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert("Не удалось выйти: " + error.message);
    return;
  }

  showAuthorization();
}

document.addEventListener("DOMContentLoaded", async () => {
  $("registerForm")?.addEventListener("submit", register);
  $("loginForm")?.addEventListener("submit", login);
  $("resetForm")?.addEventListener("submit", sendReset);
  $("recoveryForm")?.addEventListener("submit", changePassword);

  document.querySelectorAll("[data-auth-mode]").forEach(button => {
    button.addEventListener("click", () => showMode(button.dataset.authMode));
  });

  $("logoutBtn")?.addEventListener("click", logout);

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      showAuthorization();
      showMode("recovery");
      message("Введи новый пароль.");
      return;
    }

    if (session) {
      showApplication(session);
    } else {
      showAuthorization();
    }
  });

  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session) {
    showAuthorization();
  } else {
    showApplication(data.session);
  }
});

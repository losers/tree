<template>
  <router-view></router-view>
</template>

<script>
export default {
  name: "App",
  created() {
    try {
      const theme = (this.$store && this.$store.state.theme) || localStorage.getItem("bloodline-theme") || "light";
      document.documentElement.setAttribute("data-theme", theme);
      document.body.classList.toggle("theme-dark", theme === "dark");
      document.body.classList.toggle("theme-light", theme !== "dark");
    } catch (e) {
      // ignore storage errors
    }
  }
};
</script>

<style>
/* ==========================================================================
   Bloodline Simple Design System
   1 Primary color (#2563eb) + 1 Danger color (#dc2626) + clean neutrals
   ========================================================================== */
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-2: #f1f5f9;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --text: #0f172a;
  --text-muted: #475569;
  --text-subtle: #64748b;
  --primary: #2563eb;
  --primary-hover: #1d4ed8;
  --primary-soft: #eff6ff;
  --primary-border: #bfdbfe;
  --danger: #dc2626;
  --danger-hover: #b91c1c;
  --danger-soft: #fef2f2;
  --danger-border: #fecaca;
}

[data-theme="dark"],
body.theme-dark {
  --bg: #080808;
  --bg-gradient: linear-gradient(180deg, #111111 0%, #070707 55%, #000000 100%);
  --surface: #141414;
  --surface-2: #1f1f1f;
  --border: #2a2a2a;
  --border-strong: #3f3f3f;
  --text: #f5f5f5;
  --text-muted: #c4c4c4;
  --text-subtle: #8c8c8c;
  --primary: #3b82f6;
  --primary-hover: #2563eb;
  --primary-soft: #141c2b;
  --primary-border: #2563eb;
  --danger: #ef4444;
  --danger-hover: #dc2626;
  --danger-soft: #261414;
  --danger-border: #7f1d1d;
}

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  background: var(--bg-gradient, var(--bg)) !important;
  background-color: var(--bg) !important;
  background-attachment: fixed !important;
  color: var(--text) !important;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
  -webkit-font-smoothing: antialiased;
  margin: 0;
  min-height: 100%;
}

.theme-primary-color {
  color: var(--primary);
}
.theme-primary-bg {
  background-color: var(--primary-soft);
}
.theme-primary-bgdark {
  background-color: var(--primary);
}
.theme-gery-bg {
  background-color: var(--surface-2);
  border-radius: 12px;
}

.vsm--link_exact-active {
  box-shadow: 3px 0 0 0 var(--primary) inset !important;
}

/* Simple fast transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter,
.fade-leave-to {
  opacity: 0;
}

.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: opacity 0.15s ease;
}
.slide-fade-enter,
.slide-fade-leave-to {
  opacity: 0;
}

.mem-spec,
.mem-spec #app {
  overflow: hidden;
}

/* Simple flat action buttons */
.my-action-btn {
  background: var(--surface) !important;
  color: var(--text) !important;
  border: 1px solid var(--border-strong) !important;
  border-radius: 8px !important;
  padding: 8px 14px !important;
  font-weight: 600;
  font-size: 14px;
  transition: background-color 0.15s ease, border-color 0.15s ease !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
}
.my-action-btn:hover {
  background: var(--surface-2) !important;
  border-color: var(--primary) !important;
}
.my-action-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.glass-primary {
  background: var(--primary) !important;
  border-color: var(--primary) !important;
  color: #ffffff !important;
}
.glass-primary:hover {
  background: var(--primary-hover) !important;
  border-color: var(--primary-hover) !important;
}

.glass-success {
  background: var(--primary) !important;
  border-color: var(--primary) !important;
  color: #ffffff !important;
}
.glass-success:hover {
  background: var(--primary-hover) !important;
  border-color: var(--primary-hover) !important;
}

.glass-warning {
  background: var(--surface) !important;
  border-color: var(--border-strong) !important;
  color: var(--text) !important;
}
.glass-warning:hover {
  background: var(--surface-2) !important;
}

.glass-danger {
  background: var(--danger-soft) !important;
  border-color: var(--danger-border) !important;
  color: var(--danger) !important;
}
.glass-danger:hover {
  background: var(--danger) !important;
  border-color: var(--danger) !important;
  color: #ffffff !important;
}

/* Simple flat card form */
.glass-card-form {
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 12px !important;
  color: var(--text) !important;
  box-shadow: none !important;
}

/* Clean flat inputs */
.dark-input,
.dark-addon {
  background: var(--surface) !important;
  border: 1px solid var(--border-strong) !important;
  color: var(--text) !important;
  border-radius: 8px;
}
.dark-input:focus {
  border-color: var(--primary) !important;
  outline: none !important;
  box-shadow: none !important;
}
.dark-datepicker input {
  color: var(--text) !important;
  -webkit-text-fill-color: var(--text) !important;
}

/* Vue Select flat overrides */
.dark-vselect .vs__dropdown-toggle {
  background: var(--surface) !important;
  border: 1px solid var(--border-strong) !important;
  border-radius: 8px !important;
  color: var(--text) !important;
  padding: 2px 8px !important;
}
.dark-vselect .vs__selected {
  color: var(--text) !important;
  background: var(--primary-soft) !important;
  border: 1px solid var(--primary-border) !important;
  border-radius: 6px !important;
}
.dark-vselect .vs__search {
  color: var(--text) !important;
}
.dark-vselect .vs__dropdown-menu {
  background: var(--surface) !important;
  border: 1px solid var(--border-strong) !important;
  box-shadow: none !important;
}
.dark-vselect .vs__dropdown-option {
  color: var(--text) !important;
}
.dark-vselect .vs__dropdown-option--highlight {
  background: var(--primary) !important;
  color: #ffffff !important;
}
.dark-vselect .vs__open-indicator,
.dark-vselect .vs__clear {
  fill: var(--text-subtle) !important;
}

/* Simple clean spinner */
.spinner-border {
  display: inline-block;
  width: 24px !important;
  height: 24px !important;
  vertical-align: middle;
  border: 2px solid var(--border) !important;
  border-top-color: var(--primary) !important;
  border-radius: 50% !important;
  background: transparent !important;
  animation: simple-spin 0.7s linear infinite !important;
}
.spinner-border-sm {
  width: 16px !important;
  height: 16px !important;
  border-width: 2px !important;
}
.spinner-border-lg {
  width: 36px !important;
  height: 36px !important;
  border-width: 3px !important;
}

@keyframes simple-spin {
  to { transform: rotate(360deg); }
}

/* Remove extra outer glossy wrapper on popups (vue-js-modal) */
.v--modal-overlay {
  background: rgba(0, 0, 0, 0.72) !important;
}
.v--modal-overlay .v--modal-box,
.v--modal,
.vm--modal,
.glass-modal {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  border-radius: 12px !important;
  color: var(--text) !important;
}
</style>

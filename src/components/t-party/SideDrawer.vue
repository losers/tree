<template>
  <div>
    <div class="menu" @click.self="closeMenu">
      <div class="drawer" @click.self="closeMenu">
        <div class="app-menu">
          <div class="drawer-header">
            <span class="bloodline-title">Bloodline</span>
            <button class="drawer-close-btn" @click="closeMenu" aria-label="Close menu">
              <i class="icofont-close-line"></i>
            </button>
          </div>
          <ul class="menu-links" @click="closeMenu">
            <router-link :to="{ name: 'Home' }" class="menu-item-link">
              <li><i class="icofont-arrow-left drawer-icons"></i>All Families</li>
            </router-link>
            <router-link :to="{ name: 'MainTree', params: { id: $route.params.id } }" class="menu-item-link">
              <li><i class="icofont-tree drawer-icons"></i>Family Tree</li>
            </router-link>
            <router-link :to="{ name: 'RelationFinder' }" class="menu-item-link">
              <li><i class="icofont-search-2 drawer-icons"></i>Find Relation</li>
            </router-link>
            <router-link :to="{ name: 'PartialTree' }" class="menu-item-link">
              <li><i class="icofont-site-map drawer-icons"></i>Small Tree</li>
            </router-link>
            <router-link :to="{ name: 'Events' }" class="menu-item-link">
              <li><i class="icofont-ui-calendar drawer-icons"></i>Events</li>
            </router-link>
            <router-link :to="{ name: 'FamilyTimeline' }" class="menu-item-link">
              <li><i class="icofont-sand-clock drawer-icons"></i>Timeline</li>
            </router-link>
            <router-link :to="{ name: 'Stories' }" class="menu-item-link">
              <li><i class="icofont-read-book drawer-icons"></i>Stories</li>
            </router-link>
            <router-link :to="{ name: 'Quiz' }" class="menu-item-link">
              <li><i class="icofont-brain drawer-icons"></i>Quiz</li>
            </router-link>
            <router-link :to="{ name: 'Settings' }" v-if="isEditable" class="menu-item-link">
              <li><i class="icofont-gear drawer-icons"></i>Settings</li>
            </router-link>
          </ul>
        </div>
        <div class="bg-menu" @click="closeMenu"></div>
      </div>
    </div>
    <div class="menu-icon" @click="openMenu"><i class="icofont-navigation-menu"></i></div>
  </div>
</template>

<script>
import Store from "@/store/index";

export default {
  data() {
    return {
      isOpen: false,
    };
  },
  methods: {
    openMenu() {
      this.isOpen = true;
      const drawer = this.menuEl ? this.menuEl.querySelector(".drawer") : document.querySelector(".drawer");
      const menu = this.menuEl || document.querySelector(".menu");
      if (drawer) drawer.classList.add("drawer-trasform");
      if (menu) {
        menu.classList.add("fadeMe");
        menu.style.pointerEvents = "auto";
      }
    },
    closeMenu() {
      this.isOpen = false;
      const drawer = this.menuEl ? this.menuEl.querySelector(".drawer") : document.querySelector(".drawer");
      const menu = this.menuEl || document.querySelector(".menu");
      if (drawer) drawer.classList.remove("drawer-trasform");
      if (menu) {
        menu.classList.remove("fadeMe");
        menu.style.pointerEvents = "none";
      }
    },
  },
  mounted() {
    const menuEl = this.$el.querySelector(".menu");
    if (menuEl) {
      this.menuEl = menuEl;
      document.body.appendChild(menuEl);
    }
  },
  beforeDestroy() {
    if (this.menuEl && this.menuEl.parentNode === document.body) {
      document.body.removeChild(this.menuEl);
    }
  },
  computed: {
    isEditable: {
      get() {
        return Store.getters.getIsEditable;
      },
    },
  },
};
</script>

<style scoped>
.menu {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s ease;
  z-index: 200;
}
.menu.fadeMe {
  opacity: 1;
  background-color: rgba(0, 0, 0, 0.68);
}

.drawer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  transform: translateX(-100%);
  transition: transform 0.2s ease;
}
.drawer.drawer-trasform {
  pointer-events: auto;
  transform: translateX(0) !important;
}

.app-menu {
  background: var(--surface);
  border-right: 1px solid var(--border);
  width: 78%;
  max-width: 280px;
  height: 100%;
  overflow-y: auto;
}

.bg-menu {
  flex: 1;
  height: 100%;
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
}

.bloodline-title {
  color: var(--primary);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.drawer-close-btn {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
}

ul.menu-links {
  padding: 8px;
  margin: 0;
  list-style: none;
}

.menu-item-link {
  color: var(--text-muted);
  font-size: 15px;
  font-weight: 500;
  text-decoration: none !important;
  display: block;
}

li {
  display: flex;
  align-items: center;
  padding: 11px 14px;
  margin: 2px 0;
  border-radius: 8px;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.router-link-exact-active li {
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 600;
}

.drawer-icons {
  margin-right: 12px;
  font-size: 18px;
  width: 22px;
  text-align: center;
  color: var(--text-subtle);
}

.router-link-exact-active .drawer-icons {
  color: var(--primary);
}

li:hover {
  background: var(--surface-2);
  color: var(--text);
}

.menu-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text);
}
.icofont-navigation-menu {
  font-size: 22px;
}
</style>

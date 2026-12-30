<template>
  <div class="list-wrapper">
    <!-- Banner -->
    <div class="info-banner">
      <div>
        <h4 class="banner-title">Featured Families</h4>
        <p class="banner-text">Active families on Bloodline are listed here.</p>
      </div>
      <a href="mailto:bloodline.helpline@gmail.com" class="banner-btn">
        Ask a question
      </a>
    </div>

    <!-- Loader -->
    <div v-if="loading" class="loader-wrap">
      <div class="spinner-border"></div>
    </div>

    <!-- Featured Families Grid -->
    <div v-else-if="info.length > 0" class="family-grid">
      <div
        v-for="data in info"
        :key="data.id"
        class="family-card"
        :class="{ 'card-active': curFamily === data._id }"
        @click="showAuth(data.surname, data.title, data.celeb, data._id, data.contact)"
      >
        <div class="title-row">
          <h3 class="family-title">{{ data.title }}</h3>
          <span class="badge-featured">Featured</span>
        </div>

        <div class="meta-row">
          <span class="family-surname">{{ data.surname }}</span>
          <span class="status-tag">
            {{ data.celeb ? 'Public' : 'PIN locked' }}
          </span>
        </div>
      </div>
    </div>

    <div v-else class="empty-msg">
      No featured families yet.
    </div>

    <!-- Load More -->
    <div v-if="hasNext && info.length !== 0" class="load-more-wrap">
      <button
        type="button"
        @click="loadMore"
        class="btn-load-more"
        :disabled="loadingMore"
      >
        <span v-if="!loadingMore">Load more</span>
        <span v-else>Loading...</span>
      </button>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import ProdData from "@/data.js";

export default {
  name: "SuperFamilies",
  data() {
    return {
      loading: true,
      loadingMore: false,
      nextPage: 0,
      hasNext: true,
      info: [],
      curFamily: null,
    };
  },
  methods: {
    showAuth(surname, title, isCeleb, family_id, contact) {
      if (family_id && family_id === this.curFamily) {
        location.href = `/app/${surname}`;
        return;
      }
      this.$parent.showAuth(surname, title, isCeleb, family_id, contact);
    },
    getAllList(page) {
      let url = `${ProdData.getHostURL()}/meta?type=3`;
      if (page) {
        url += `&page=${page}`;
      }
      axios
        .get(url)
        .then((response) => {
          this.info = this.info.concat(response.data.list);
          this.curFamily = response.data.cur_family;
          this.nextPage = response.data.next_page;
          this.hasNext = response.data.has_next;
        })
        .catch((error) => {
          console.error(error);
        })
        .finally(() => {
          this.loading = false;
          this.loadingMore = false;
        });
    },
    loadMore() {
      this.loadingMore = true;
      this.getAllList(this.nextPage);
    },
  },
  mounted() {
    this.getAllList();
  },
};
</script>

<style scoped>
.list-wrapper {
  width: 100%;
}

.info-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  border-radius: 10px;
  padding: 16px 20px;
  margin-bottom: 24px;
}

.banner-title {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.banner-text {
  margin: 0;
  color: var(--text-muted);
  font-size: 14px;
}

.banner-btn {
  padding: 7px 14px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
}

.banner-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.loader-wrap {
  display: flex;
  justify-content: center;
  padding: 48px 0;
}

.family-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.family-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 18px 20px;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.family-card:hover {
  border-color: var(--primary);
}

.card-active {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.family-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
  margin: 0;
}

.badge-featured {
  font-size: 11px;
  font-weight: 600;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  padding: 2px 8px;
  border-radius: 6px;
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.family-surname {
  font-size: 13px;
  color: var(--primary);
  font-weight: 500;
}

.status-tag {
  font-size: 12px;
  color: var(--text-subtle);
}

.empty-msg {
  text-align: center;
  padding: 40px 16px;
  color: var(--text-subtle);
  font-size: 14px;
}

.load-more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

.btn-load-more {
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text);
  padding: 9px 22px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  min-width: 140px;
}

.btn-load-more:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary);
}

@media (max-width: 768px) {
  .family-grid {
    grid-template-columns: 1fr;
  }
}
</style>

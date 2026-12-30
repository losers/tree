<template>
  <div class="list-wrapper">
    <!-- Info Banner -->
    <div class="info-banner">
      <div class="banner-icon">
        <i class="icofont-light-bulb"></i>
      </div>
      <div>
        <h4 class="banner-title">Want to add an example tree?</h4>
        <p class="banner-text">
          Create a normal family tree, then email the family name to
          <a href="mailto:hello@bloodline.app" class="banner-link">hello@bloodline.app</a>.
        </p>
      </div>
    </div>

    <!-- Loader -->
    <div v-if="loading" class="loader-wrap">
      <div class="spinner-border"></div>
    </div>

    <!-- Demo Families List -->
    <div v-else-if="info.length > 0" class="family-grid">
      <div
        v-for="data in info"
        :key="data.id"
        class="family-card"
        @click="goto(data.surname)"
      >
        <div class="card-top">
          <div class="family-icon">
            <i class="icofont-tree"></i>
          </div>
          <div class="family-info">
            <h3 class="family-title">{{ data.title }}</h3>
            <div v-if="data.contras" class="contributors-wrap">
              <span class="contri-label">Added by:</span>
              <span v-for="(contra, i) in data.contras" :key="i" class="contri-item">
                <a :href="contra.link" @click.stop target="_blank">{{ contra.name }}</a><span v-if="i < data.contras.length - 1">, </span>
              </span>
            </div>
          </div>
        </div>

        <div class="meta-row">
          <span class="status-tag">
            <i class="icofont-unlock"></i> Public example
          </span>
          <i class="icofont-arrow-right card-arrow"></i>
        </div>
      </div>
    </div>

    <div v-else class="empty-msg">
      <i class="icofont-light-bulb empty-icon"></i>
      <p class="mb-0">No example families yet.</p>
    </div>

    <!-- Load More -->
    <div v-if="hasNext && info.length !== 0" class="load-more-wrap">
      <button
        type="button"
        @click="loadMore"
        class="btn-load-more"
        :disabled="loadingMore"
      >
        <span v-if="!loadingMore">Load more <i class="icofont-simple-down ml-1"></i></span>
        <span v-else>Loading...</span>
      </button>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import ProdData from "@/data.js";

export default {
  name: "DemoFamilies",
  data() {
    return {
      loading: true,
      loadingMore: false,
      nextPage: 0,
      hasNext: true,
      info: [],
    };
  },
  methods: {
    goto(surname) {
      location.href = `/app/${surname}`;
    },
    getAllList(page) {
      let url = `${ProdData.getHostURL()}/meta?type=2`;
      if (page) {
        url += `&page=${page}`;
      }
      axios
        .get(url)
        .then((response) => {
          this.info = this.info.concat(response.data.list);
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
  gap: 14px;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 24px;
}

.banner-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--primary-border);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.banner-title {
  margin: 0 0 2px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.banner-text {
  margin: 0;
  color: var(--text-muted);
  font-size: 14px;
}

.banner-link {
  color: var(--primary);
  text-decoration: underline;
}

.loader-wrap {
  display: flex;
  justify-content: center;
  padding: 48px 0;
}

.family-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.family-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 18px;
  cursor: pointer;
  transition: border-color 0.15s ease;
}

.family-card:hover {
  border-color: var(--primary);
}

.family-card:hover .card-arrow {
  color: var(--primary);
}

.card-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.family-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.family-info {
  flex: 1;
  min-width: 0;
}

.family-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  margin: 0 0 4px;
}

.contributors-wrap {
  font-size: 12.5px;
  color: var(--text-subtle);
}

.contri-label {
  margin-right: 4px;
}

.contri-item a {
  color: var(--primary);
  text-decoration: none;
}

.contri-item a:hover {
  text-decoration: underline;
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--primary);
  font-weight: 500;
}

.card-arrow {
  font-size: 16px;
  color: var(--text-subtle);
  transition: color 0.15s ease;
}

.empty-msg {
  text-align: center;
  padding: 48px 16px;
  color: var(--text-subtle);
  font-size: 14px;
}

.empty-icon {
  display: block;
  font-size: 36px;
  color: var(--primary);
  margin-bottom: 10px;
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

<template>
  <div class="list-wrapper">
    <!-- Loader -->
    <div v-if="loading" class="loader-wrap">
      <div class="spinner-border"></div>
    </div>

    <!-- All Families List -->
    <div v-else-if="info.length > 0" class="family-grid">
      <div
        v-for="data in info"
        :key="data.id"
        class="family-card"
        :class="{ 'card-active': curFamily === data._id }"
        @click="showAuth(data.surname, data.title, data.celeb, data._id, data.contact)"
      >
        <div class="card-top">
          <div class="family-icon" :class="{ 'is-featured': data.b_coins && data.b_coins > 0 }">
            <i :class="data.b_coins && data.b_coins > 0 ? 'icofont-star' : 'icofont-tree'"></i>
          </div>

          <div class="family-info">
            <div class="title-row">
              <h3 class="family-title">{{ data.title }}</h3>
              <span
                v-if="data.b_coins && data.b_coins > 0"
                class="badge-featured"
              >
                <i class="icofont-star"></i> Featured
              </span>
            </div>
            <span class="family-surname">{{ data.surname }}</span>
          </div>
        </div>

        <div class="meta-row">
          <span v-if="curFamily === data._id" class="active-tag">
            <i class="icofont-check-circled"></i> Your family
          </span>
          <span v-else class="status-tag">
            <i :class="data.celeb ? 'icofont-unlock' : 'icofont-lock'"></i>
            {{ data.celeb ? 'Public' : 'PIN locked' }}
          </span>
          <i class="icofont-arrow-right card-arrow"></i>
        </div>
      </div>
    </div>

    <div v-else class="empty-msg">
      <i class="icofont-search-document empty-icon"></i>
      <p class="mb-0">No families found.</p>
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
  name: "AllFamiliesList",
  props: {
    searchOverride: {
      type: String,
      default: ""
    }
  },
  data() {
    return {
      info: [],
      curFamily: {},
      totalFamilies: "",
      nextPage: {},
      hasNext: {},
      loading: true,
      loadingMore: false,
    };
  },
  watch: {
    searchOverride(newVal) {
      this.search(newVal);
    }
  },
  methods: {
    getAllList(page) {
      let url = `${ProdData.getHostURL()}/meta`;
      if (page) {
        url += `?page=${page}`;
      }
      axios
        .get(url)
        .then((response) => {
          this.info = this.info.concat(response.data.list);
          this.curFamily = response.data.cur_family;
          this.totalFamilies = response.data.total_families;
          this.$emit('total-families-loaded', this.totalFamilies);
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
    search(text) {
      if (text) {
        this.loading = true;
        axios
          .get(ProdData.getHostURL() + "/meta/search?text=" + text)
          .then((response) => {
            this.info = response.data.list;
            this.curFamily = response.data.cur_family;
            this.hasNext = false;
          })
          .catch((error) => {
            console.error(error);
          })
          .finally(() => {
            this.loading = false;
          });
      } else {
        this.info = [];
        this.loading = true;
        this.getAllList();
      }
    },
    showAuth(surname, title, isCeleb, family_id, contact) {
      if (family_id && family_id === this.curFamily) {
        location.href = `/app/${surname}`;
        return;
      }
      this.$parent.showAuth(surname, title, isCeleb, family_id, contact);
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
  justify-content: center;
  gap: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 18px;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.family-card:hover {
  border-color: var(--primary);
}

.family-card:hover .card-arrow {
  color: var(--primary);
}

.card-active {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.card-top {
  display: flex;
  align-items: center;
  gap: 12px;
}

.family-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.card-active .family-icon {
  background: var(--primary-soft);
  border-color: var(--primary-border);
  color: var(--primary);
}

.family-icon.is-featured,
.card-active .family-icon.is-featured {
  background: #000000;
  border: 1px solid #d4af37;
  color: #f5c542;
}

.family-info {
  flex: 1;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}

.family-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.badge-featured {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: #f5c542;
  background: #000000;
  border: 1px solid #d4af37;
  padding: 2px 7px;
  border-radius: 6px;
  white-space: nowrap;
  flex-shrink: 0;
}

.family-surname {
  font-size: 13px;
  color: var(--primary);
  font-weight: 500;
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-left: 52px;
}

.status-tag,
.active-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--text-subtle);
}

.active-tag {
  color: var(--primary);
  font-weight: 600;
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

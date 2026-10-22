/* Isolated by user/workspace/page: a successful tab can only remove its own draft. */
(function(root) {
  'use strict';
  function create(storage, workspace, user, pageId) {
    const getStorage = () => storage || root.localStorage;
    const prefix = `nolvya:unsaved:v2:${encodeURIComponent(workspace)}:${encodeURIComponent(user)}:`;
    const key = prefix + pageId;
    return {
      key,
      write(value) { getStorage().setItem(key, JSON.stringify(value)); },
      clear() { getStorage().removeItem(key); },
      list() {
        const drafts = [];
        for (let i = 0; i < getStorage().length; i++) {
          const name = getStorage().key(i);
          if (!name?.startsWith(prefix)) continue;
          try {
            const value = JSON.parse(getStorage().getItem(name));
            if (value?.state && Number.isInteger(value.version)) drafts.push({key: name, ...value});
          } catch { /* Keep unreadable entries; never erase another session's data. */ }
        }
        return drafts.sort((a,b) => b.savedLocallyAt - a.savedLocallyAt);
      }
    };
  }
  root.NolvyaDrafts = {create};
  if (typeof module !== 'undefined') module.exports = {create};
})(globalThis);

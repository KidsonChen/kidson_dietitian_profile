(() => {
  const blogOrigin = "https://kidson-dietitian-profile.kidson7911.workers.dev";
  const destination = new URL(
    `${window.location.pathname}${window.location.search}${window.location.hash}`,
    blogOrigin
  );
  if (window.location.origin !== blogOrigin) {
    window.location.replace(destination.href);
  }
})();

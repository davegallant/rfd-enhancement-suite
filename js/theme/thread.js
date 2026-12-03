(() => {
  const api = globalThis.RFDModern ||= {};
  function enhance(root, journal) {
    const { SELECTORS } = api.adapters;
    const posts = root.matches?.(SELECTORS.post) ? [root] : [...root.querySelectorAll(SELECTORS.post)];
    for (const post of posts) {
      if (!post.querySelector('.post_body .post_content')) continue;
      journal.setAttribute(post, 'data-rfdm-role', 'post');
      for (const body of post.querySelectorAll('.post_body .post_content')) journal.setAttribute(body, 'data-rfdm-role', 'post-body');
      for (const item of post.querySelectorAll('.post_profilearea :is(.profile_datejoined, .profile_numposts, .profile_upvotes, .profile_location), .thread_op_meta > :is(.thread_op_joined, .thread_op_upvotes, .thread_op_location), .thread_op_meta > .thread_op_joined + span:not([class])')) journal.setAttribute(item, 'data-rfdm-role', 'profile-stats');
    }
  }
  api.thread = { enhance };
})();

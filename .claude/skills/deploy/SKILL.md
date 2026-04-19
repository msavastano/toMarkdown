---
name: deploy
description: Deploy the application to production
disable-model-invocation: true
---

Deploy $ARGUMENTS to production:

1. Run the test suite
2. Run the linter and type checker
3. Build the application
4. Push to the deployment target
5. Verify the deployment succeeded

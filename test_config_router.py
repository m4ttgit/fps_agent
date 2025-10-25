#!/usr/bin/env python3

import sys
import os
sys.path.append('fps-ai-assistant/backend')

try:
    from app.routers.config import router
    print('Config router imported successfully')
    print('Routes:', [route.path for route in router.routes])
except Exception as e:
    print('Error importing config router:', e)
    import traceback
    traceback.print_exc()
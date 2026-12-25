import { inject, makeEnvironmentProviders } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { BASE_PATH as ACCOUNT_BASE_PATH } from './generated/account/variables';
import { BASE_PATH as ADMIN_CATALOG_BASE_PATH } from './generated/admin-catalog/variables';
import { BASE_PATH as ADMIN_CONTENT_BASE_PATH } from './generated/admin-content/variables';
import { BASE_PATH as ADMIN_FINANCE_BASE_PATH } from './generated/admin-finance/variables';
import { BASE_PATH as ADMIN_OPERATIONS_BASE_PATH } from './generated/admin-operations/variables';
import { BASE_PATH as ADMIN_RAFFLES_BASE_PATH } from './generated/admin-raffles/variables';
import { BASE_PATH as CATALOG_BASE_PATH } from './generated/catalog/variables';
import { BASE_PATH as CONTENT_BASE_PATH } from './generated/content/variables';
import { BASE_PATH as CORE_BASE_PATH } from './generated/core/variables';
import { BASE_PATH as MOTORCYCLES_BASE_PATH } from './generated/motorcycles/variables';
import { BASE_PATH as RAFFLES_BASE_PATH } from './generated/raffles/variables';
import { BASE_PATH as SEARCH_BASE_PATH } from './generated/search/variables';

/** Each generated client has its own token: all of them follow the configured API address. */
export const provideApiBasePaths = () =>
  makeEnvironmentProviders(
    [
      CORE_BASE_PATH,
      CONTENT_BASE_PATH,
      CATALOG_BASE_PATH,
      MOTORCYCLES_BASE_PATH,
      SEARCH_BASE_PATH,
      ADMIN_CONTENT_BASE_PATH,
      ADMIN_CATALOG_BASE_PATH,
      ADMIN_RAFFLES_BASE_PATH,
      ADMIN_FINANCE_BASE_PATH,
      ADMIN_OPERATIONS_BASE_PATH,
      ACCOUNT_BASE_PATH,
      RAFFLES_BASE_PATH,
    ].map((provide) => ({ provide, useFactory: () => inject(API_BASE_URL) })),
  );

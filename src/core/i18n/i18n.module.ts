import { Module } from '@nestjs/common';
import { AcceptLanguageResolver, HeaderResolver, I18nJsonLoader, I18nModule } from 'nestjs-i18n';
import * as path from 'path';

@Module({
  imports: [
    I18nModule.forRoot({
      fallbackLanguage: 'en',
      loader: I18nJsonLoader,
      loaderOptions: {
        path: path.join(__dirname, '../../../i18n/'),
        watch: process.env.NODE_ENV !== 'production',
      },
      resolvers: [{ use: HeaderResolver, options: ['accept-language'] }, AcceptLanguageResolver],
    }),
  ],
  exports: [I18nModule],
})
export class I18nCoreModule {}

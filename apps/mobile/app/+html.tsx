import type {PropsWithChildren} from 'react';
import {ScrollViewStyleReset} from 'expo-router/html';
import {GOATCOUNTER_ENDPOINT, GOATCOUNTER_SCRIPT} from '../src/analytics-config';

/** Root HTML for the web export (Expo Router default template plus GoatCounter). Runs only in Node at export time. */
export default function Root({children}: PropsWithChildren) {
  return <html lang="es">
    <head>
      <meta charSet="utf-8"/>
      <meta httpEquiv="X-UA-Compatible" content="IE=edge"/>
      <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no"/>
      <title>ONDA</title>
      <ScrollViewStyleReset/>
      <script dangerouslySetInnerHTML={{__html: 'window.goatcounter={no_onload:true,no_events:true};'}}/>
      <script async src={GOATCOUNTER_SCRIPT} data-goatcounter={GOATCOUNTER_ENDPOINT}/>
    </head>
    <body>
      <noscript>Necesitas activar JavaScript para usar ONDA.</noscript>
      {children}
    </body>
  </html>;
}

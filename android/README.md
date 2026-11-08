# Nolvya One Android

Aplicativo Android que acessa o serviço Nolvya existente em HTTPS, mantendo o login e os dados no backend PHP/MySQL. O estado da sessão é mantido por cookies WebView; não há senha armazenada pelo aplicativo.

## Gerar APK

No GitHub, abra **Actions → Build Nolvya One Android APK → Run workflow**. Ao concluir, baixe o artefato **Nolvya-One-Android-debug** e instale o APK no Android. O APK de debug é para uso e validação; uma versão distribuível na Play Store exige assinatura de release.

O app usa uma barra superior e uma barra inferior nativas, preserva a sessão WebView e aplica viewport móvel e gesto de rolagem vertical de um dedo.

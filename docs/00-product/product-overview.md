# Bee Cuore Lite — Visión general

## 1. Qué es

Bee Cuore Lite es la edición gratuita y autogestionada de Bee Cuore. Permite a una organización disponer de su propia instalación de la plataforma en un servidor que controla, gestionar a sus usuarios y ampliar las capacidades del entorno mediante módulos.

Lite no es una demostración, una versión temporal ni un producto técnicamente desconectado de Bee Cuore. Su objetivo es ofrecer una plataforma útil por sí misma y mantener la compatibilidad con el ecosistema común.

## 2. Modelo de instalación

Cada instalación Lite representa una única organización.

- La instalación tiene un único ámbito organizativo.
- La organización puede disponer de varios usuarios.
- Los usuarios pertenecen a esa organización.
- No existe en Lite una consola para administrar múltiples organizaciones independientes dentro de la misma instalación.
- La organización administra su propia instalación y sus datos.

Por tanto, *single-tenant* describe el número de organizaciones atendidas por una instalación; no limita el número de usuarios a una sola persona.

## 3. Extensibilidad

La extensibilidad es una característica central de Lite.

La edición Lite debe conservar el contrato técnico compartido con Bee Cuore para:

- manifiestos y estructura de módulos;
- dependencias y compatibilidad de versiones;
- permisos declarados por los módulos;
- APIs y puntos de integración;
- SDK y herramientas de desarrollo;
- instalación, actualización y ciclo de vida de módulos;
- mecanismos de integridad, firma y confianza de paquetes.

La disponibilidad de una función comercial puede depender de la edición o licencia, pero no se deben crear contratos de módulos distintos sin una razón técnica justificada.

## 4. Compatibilidad de módulos

Un módulo desarrollado para Bee Cuore debe poder funcionar en Lite por defecto cuando:

1. respeta el contrato técnico común;
2. sus dependencias son compatibles con la instalación;
3. no requiere una capacidad exclusiva de la plataforma comercial;
4. la instalación confía en el origen y la integridad del paquete;
5. los permisos necesarios pueden concederse en Lite.

Si un módulo necesita una capacidad exclusiva de Bee Cuore, esa dependencia debe declararse y comprobarse explícitamente. No debe fallar de forma silenciosa ni descubrirse únicamente después de instalarlo.

## 5. Qué no pretende ser Lite

Lite no pretende ofrecer la administración centralizada de una plataforma con múltiples organizaciones, ni los servicios operativos propios de una oferta SaaS multi-tenant.

Tampoco debe limitarse artificialmente en aspectos como la calidad del motor, la seguridad, la extensibilidad o la compatibilidad de módulos para provocar una contratación.

## 6. Principios de diseño

1. Una instalación, una organización.
2. Varios usuarios dentro de esa organización.
3. El mismo motor y contrato técnico de módulos que Bee Cuore.
4. Las capacidades comerciales se delimitan mediante licencias y capacidades explícitas.
5. La seguridad y el aislamiento de datos son obligatorios también en Lite.
6. La documentación distingue entre decisiones, propuestas e implementación verificada.

## 7. Estado

Este documento define la intención de producto acordada como base de diseño. No certifica que las capacidades descritas estén ya implementadas en el repositorio Lite.

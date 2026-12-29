# BK SOFT — Comandos Git

> Repo: https://github.com/Kelm-Ismael/seminario · rama principal: `main`

## Índice

1. [Configuración (una vez por PC)](#1-configuración-una-vez-por-pc)
2. [Flujo diario](#2-flujo-diario)
3. [Trabajar cada caso de uso en su rama](#3-trabajar-cada-caso-de-uso-en-su-rama)
4. [Aplicar un bundle que te pasaron](#4-aplicar-un-bundle-que-te-pasaron)
5. [Ramas](#5-ramas)
6. [Ver información](#6-ver-información)
7. [Deshacer](#7-deshacer)
8. [Peligrosos](#8-peligrosos)

---

## 1. Configuración (una vez por PC)

```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu@email.com"

git clone https://github.com/Kelm-Ismael/seminario.git   # baja el repo a una carpeta nueva
cd seminario/backend && npm install                      # instala las dependencias
```

---

## 2. Flujo diario

Siempre desde la raíz del repo (`.../seminario`):

| Paso | Comando | Qué hace |
|---|---|---|
| 1° | `git pull` | Trae lo último de GitHub |
| 2° | `git status` | Muestra qué cambió |
| 3° | `git add .` | Agrega todos los cambios |
| 4° | `git commit -m "mensaje"` | Guarda los cambios con un mensaje claro |
| 5° | `git push` | Los sube a GitHub |

```bash
# Agregar solo algunos archivos
git add backend/src/archivo.ts frontend/pagina.html

# Agregar todo, incluidos los archivos BORRADOS
git add -A
```

---

## 3. Trabajar cada caso de uso en su rama

**a) Crear la rama desde `main` actualizado**

```bash
git checkout main                       # pasar a la rama main
git pull                                # traer lo último
git checkout -b cu07-nombre-del-cu      # crear la rama y pasarse a ella
git push -u origin cu07-nombre-del-cu   # subirla a GitHub (solo la primera vez)
```

**b) Trabajar normalmente en la rama**

```bash
git add .
git commit -m "mensaje"
git push
```

**c) Traer a la rama lo nuevo que haya en `main`**

```bash
git fetch origin        # descarga lo nuevo de GitHub sin tocar tus archivos
git merge origin/main   # lo une a tu rama
```

**d) Terminado el caso de uso: unirlo a `main`**

Antes de unir, corré `npx tsc --noEmit` y `npm test` en `backend`.

```bash
git checkout main
git pull
git merge --ff-only cu07-nombre-del-cu   # si falla, usá: git merge cu07-nombre-del-cu
git push origin main
git status -sb                           # tiene que decir: ## main...origin/main
```

**e) Borrar la rama cuando ya está unida**

```bash
git branch -d cu07-nombre-del-cu                # en tu PC
git push origin --delete cu07-nombre-del-cu     # en GitHub
```

---

## 4. Aplicar un bundle que te pasaron

Copiá el `.bundle` en la carpeta `seminario`:

```bash
git checkout main
git pull
git fetch ./cu06.bundle cu06-cerrar-sesion:cu06-cerrar-sesion   # trae la rama del bundle
git checkout cu06-cerrar-sesion
mkdir -p ../bundles && mv cu06.bundle ../bundles/              # sacarlo del repo
```

> ⚠️ Los `.bundle` no se commitean.
>
> Si el caso de uso trae SQL, corré el SQL en Supabase **antes** de unir a `main`.

---

## 5. Ramas

| Comando | Qué hace |
|---|---|
| `git branch` | Lista las ramas locales (`*` = rama actual) |
| `git branch -a` | Lista también las ramas de GitHub |
| `git checkout nombre-rama` | Cambia de rama |
| `git switch nombre-rama` | Igual que `checkout` (forma nueva) |

---

## 6. Ver información

| Comando | Qué hace |
|---|---|
| `git log --oneline -10` | Últimos 10 commits, uno por línea |
| `git log --oneline --graph --all` | Historial con todas las ramas |
| `git diff` | Cambios que todavía no agregaste |
| `git status -sb` | Estado corto, y si estás adelante o atrás de GitHub |
| `git rev-parse --show-toplevel` | En qué carpeta está el repo |
| `git ls-files backend/tests` | Qué archivos de esa carpeta ya están en git |
| `git check-ignore -v archivo` | Por qué git ignora un archivo |

---

## 7. Deshacer

> Leer antes de usar.

```bash
# Descartar los cambios de un archivo (vuelve a como estaba en el último commit)
git restore archivo

# Sacar un archivo del "git add" sin perder los cambios
git restore --staged archivo
```

**Cancelar el último commit, si TODAVÍA NO hiciste push:**

```bash
git reset --soft HEAD~1   # deshace el commit; los cambios quedan listos para commitear
git reset HEAD~1          # deshace el commit; los cambios quedan en tus archivos
```

**Cancelar el último commit, si YA hiciste push:**

```bash
git revert HEAD   # crea un commit que lo deshace (seguro)
git push
```

**Otros:**

```bash
# Corregir el mensaje del último commit (sin push)
git commit --amend -m "nuevo mensaje"

# Guardar cambios aparte sin commitear (por ejemplo, para cambiar de rama)
git stash -u     # los guarda
git stash pop    # los recupera
```

---

## 8. Peligrosos

> ⚠️ **Borran cosas sin pasar por la papelera.** Antes de usarlos:
> - Fijate con `git rev-parse --show-toplevel` que estés en la carpeta del repo.
> - Si dudás, hacé primero `git stash -u`.

Dejar tu PC igual a GitHub, descartando **todo** lo local:

```bash
git fetch origin
git reset --hard origin/main   # borra tus commits y cambios sin subir
git clean -fd                  # borra los archivos nuevos que nunca agregaste
```
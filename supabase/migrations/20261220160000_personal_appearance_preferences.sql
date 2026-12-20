-- Personalização da aparência: temas escuro e claro, escuro como padrão e verde-limão como cor principal.

alter table public.personal_workspaces drop constraint personal_workspaces_theme_check;

update public.personal_workspaces set theme = 'dark' where theme = 'system';
update public.personal_workspaces set accent_color = '#a3e635' where lower(accent_color) = '#19654c';

alter table public.personal_workspaces
  alter column theme set default 'dark',
  alter column accent_color set default '#a3e635',
  add constraint personal_workspaces_theme_check check (theme in ('dark', 'light'));

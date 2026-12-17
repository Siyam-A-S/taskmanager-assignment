-- Proves that users can only reach their own tasks. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'user-a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'user-b@example.com');

-- User A creates a task.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';

select lives_ok(
  $$ insert into public.tasks (title) values ('Task of A') $$,
  'a user can create a task'
);
select results_eq(
  $$ select user_id, status::text, priority::text from public.tasks $$,
  $$ values ('00000000-0000-0000-0000-00000000000a'::uuid, 'todo', 'medium') $$,
  'the new task belongs to the caller and gets the defaults'
);
select lives_ok(
  $$ update public.tasks set status = 'completed' $$,
  'a user can update their own task'
);
select throws_ok(
  $$ insert into public.tasks (title) values ('   ') $$,
  '23514', null, 'a blank title is rejected'
);
select throws_ok(
  $$ insert into public.tasks (title) values (repeat('x', 201)) $$,
  '23514', null, 'a title over 200 characters is rejected'
);
select throws_ok(
  $$ insert into public.tasks (title, user_id) values ('Forged', '00000000-0000-0000-0000-00000000000b') $$,
  '42501', null, 'a client cannot set user_id when creating a task'
);
select throws_ok(
  $$ update public.tasks set user_id = '00000000-0000-0000-0000-00000000000b' $$,
  '42501', null, 'a client cannot hand a task to another user'
);

-- User B tries to reach it.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000b", "role": "authenticated"}';

select is_empty($$ select * from public.tasks $$, 'another user cannot see the task');
select is_empty(
  $$ update public.tasks set title = 'Hacked' returning id $$,
  'another user cannot update the task'
);
select is_empty(
  $$ delete from public.tasks returning id $$,
  'another user cannot delete the task'
);

-- The policies must hold by themselves, even if a later migration widens the
-- column grants. This grant is rolled back with the rest of the test.
reset role;
grant insert (user_id), update (user_id) on public.tasks to authenticated;
set local role authenticated;

select throws_ok(
  $$ insert into public.tasks (title, user_id) values ('Forged', '00000000-0000-0000-0000-00000000000a') $$,
  '42501', 'new row violates row-level security policy for table "tasks"',
  'the insert policy blocks creating a task for someone else'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select throws_ok(
  $$ update public.tasks set user_id = '00000000-0000-0000-0000-00000000000b' $$,
  '42501', 'new row violates row-level security policy for table "tasks"',
  'the update policy blocks giving a task away'
);

-- Requests without a signed-in user get nothing.
reset role;
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok($$ select * from public.tasks $$, '42501', null, 'anon cannot read');
select throws_ok($$ insert into public.tasks (title) values ('x') $$, '42501', null, 'anon cannot create');
select throws_ok($$ update public.tasks set title = 'x' $$, '42501', null, 'anon cannot update');
select throws_ok($$ delete from public.tasks $$, '42501', null, 'anon cannot delete');

-- The original task survived all of it.
reset role;
select results_eq(
  $$ select title, status::text from public.tasks
     where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') $$,
  $$ values ('Task of A', 'completed') $$,
  'the task is unchanged by everyone else'
);

select * from finish();
rollback;

<button class="imrnes-backdrop" type="button" tabindex="-1" aria-label="{{tx("imrnes:close-channels")}}" hidden></button>
<aside id="imrnes-channels" class="imrnes-channels" aria-label="{{tx("imrnes:channels")}}">
	<div class="imrnes-community-header">
		<a class="imrnes-community-brand" href="{relative_path}/categories"><span class="imrnes-community-icon" aria-hidden="true">I</span><span>{config.siteTitle}<small>{{tx("imrnes:community")}}</small></span></a>
		<button type="button" class="btn btn-ghost imrnes-channel-close" aria-label="{{tx("imrnes:close-channels")}}"><i class="fa fa-xmark" aria-hidden="true"></i></button>
	</div>
	<div class="imrnes-channel-scroll">
		<nav class="imrnes-shortcuts" aria-label="{{tx("imrnes:discover")}}">
			<a href="{relative_path}/categories" data-imrnes-route="categories"><i class="fa fa-compass" aria-hidden="true"></i>{{tx("imrnes:browse")}}</a>
			<a href="{relative_path}/recent" data-imrnes-route="recent"><i class="fa fa-clock" aria-hidden="true"></i>{{tx("imrnes:latest")}}</a>
			{{{ if config.loggedIn }}}<a href="{relative_path}/unread" data-imrnes-route="unread"><i class="fa fa-inbox" aria-hidden="true"></i>{{tx("imrnes:unread")}}</a>{{{ end }}}
			{{{ if (config.loggedIn && canChat) }}}<a href="{relative_path}/chats" data-imrnes-route="chats"><i class="fa fa-comment-dots" aria-hidden="true"></i>{{tx("imrnes:messages")}}</a>{{{ end }}}
			<a href="{relative_path}/popular" data-imrnes-route="popular"><i class="fa fa-fire" aria-hidden="true"></i>{{tx("imrnes:popular")}}</a>
		</nav>
		<div class="imrnes-channel-section"><h2>{{tx("imrnes:channels")}}</h2><a href="{relative_path}/categories" aria-label="{{tx("imrnes:browse")}}"><i class="fa fa-arrow-up-right-from-square" aria-hidden="true"></i></a></div>
		<label class="visually-hidden" for="imrnes-channel-search">{{tx("imrnes:find-channel")}}</label>
		<div class="imrnes-channel-search"><i class="fa fa-search" aria-hidden="true"></i><input id="imrnes-channel-search" type="search" placeholder="{{tx("imrnes:find-channel")}}" autocomplete="off" /></div>
		<nav id="imrnes-channel-list" aria-label="{{tx("imrnes:channels")}}"><a href="{relative_path}/categories" class="imrnes-channel-fallback">{{tx("imrnes:browse")}} <i class="fa fa-arrow-right" aria-hidden="true"></i></a></nav>
		<p class="imrnes-channel-empty text-muted small px-3" role="status" hidden>{{tx("imrnes:no-channels")}}</p>
		<button type="button" class="btn btn-ghost btn-sm mx-3 imrnes-retry" hidden>{{tx("imrnes:retry")}}</button>
	</div>
	<div class="imrnes-channel-footer">
		{{{ if config.loggedIn }}}
		<a href="{relative_path}/me" class="imrnes-account"><i class="fa fa-circle-user" aria-hidden="true"></i><span>{{txDisplayname(user)}}<small>{{tx("imrnes:profile")}}</small></span></a>
		{{{ else }}}
		<span class="imrnes-footer-note">{{tx("imrnes:join-caption")}}</span>
		<a href="{relative_path}/login" class="btn btn-primary w-100">{{tx("global:login")}} <i class="fa fa-arrow-right" aria-hidden="true"></i></a>
		{{{ end }}}
	</div>
</aside>

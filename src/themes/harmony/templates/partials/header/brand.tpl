<div class="imrnes-topbar">
	<button type="button" class="imrnes-channel-toggle btn btn-ghost" aria-controls="imrnes-channels" aria-expanded="false" aria-label="{{tx("imrnes:open-channels")}}"><i class="fa fa-bars" aria-hidden="true"></i></button>
	<a href="{relative_path}/categories" class="imrnes-location"><span class="imrnes-hash" aria-hidden="true">#</span> <span data-imrnes-location>{{tx("imrnes:community")}}</span></a>
	<span class="imrnes-topbar-divider" aria-hidden="true"></span><span class="imrnes-topbar-caption">{{tx("imrnes:tagline")}}</span>
	<a href="{relative_path}/search" class="imrnes-search-link" aria-label="{{tx("global:search")}}"><i class="fa fa-search" aria-hidden="true"></i><span>{{tx("global:search")}}</span><kbd>/</kbd></a>
</div>
{{{ if widgets.brand-header.length }}}
<div data-widget-area="brand-header" class="px-3">{{{ each widgets.brand-header }}}{{./html}}{{{ end }}}</div>
{{{ end }}}

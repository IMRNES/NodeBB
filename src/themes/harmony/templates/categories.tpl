<div data-widget-area="header">
	{{{ each widgets.header }}}
	{{widgets.header.html}}
	{{{ end }}}
</div>
<section class="imrnes-welcome" aria-labelledby="imrnes-welcome-title">
	<span class="imrnes-eyebrow"><span aria-hidden="true"></span>{{tx("imrnes:community")}}</span>
	<h1 id="imrnes-welcome-title">{{tx("imrnes:welcome")}}</h1>
	<p>{{tx("imrnes:welcome-description")}}</p>
	<div class="imrnes-welcome-actions"><a class="btn btn-primary" href="{config.relative_path}/recent">{{tx("imrnes:explore-discussions")}} <i class="fa fa-arrow-right" aria-hidden="true"></i></a><a class="btn btn-ghost" href="#imrnes-directory">{{tx("imrnes:choose-channel")}} <i class="fa fa-hashtag" aria-hidden="true"></i></a></div>
	<div class="imrnes-welcome-art" aria-hidden="true"><i class="fa fa-comments"></i><span>#</span></div>
</section>
<nav class="imrnes-feed-tabs" aria-label="{{tx("imrnes:discover")}}"><a href="{config.relative_path}/categories" aria-current="page">{{tx("imrnes:browse")}}</a><a href="{config.relative_path}/recent">{{tx("imrnes:latest")}}</a><a href="{config.relative_path}/popular">{{tx("imrnes:popular")}}</a></nav>
<div class="imrnes-directory-header" id="imrnes-directory"><div><h2>{{tx("imrnes:find-your-space")}}</h2><p>{{tx("imrnes:directory-description")}}</p></div><div class="imrnes-directory-search"><i class="fa fa-search" aria-hidden="true"></i><label for="imrnes-directory-filter" class="visually-hidden">{{tx("imrnes:filter-page")}}</label><input id="imrnes-directory-filter" type="search" placeholder="{{tx("imrnes:filter-page")}}" autocomplete="off" /></div></div>
<p id="imrnes-directory-empty" class="text-muted" role="status" hidden>{{tx("imrnes:no-channels")}}</p>
<div class="row flex-fill py-2">
	<div class="{{{ if widgets.sidebar.length }}}col-lg-9 col-sm-12{{{ else }}}col-lg-12{{{ end }}}">
		{{{ if pagination.pages.length }}}
		<div><!-- IMPORT partials/category/selector-dropdown-left.tpl --></div>
		{{{ end }}}
		<ul class="categories-list list-unstyled" itemscope itemtype="http://www.schema.org/ItemList">
			{{{ each categories }}}
			<!-- IMPORT partials/categories/item.tpl -->
			{{{ end }}}
		</ul>

		<!-- IMPORT partials/paginator.tpl -->
	</div>
	<div data-widget-area="sidebar" class="col-lg-3 col-sm-12 {{{ if !widgets.sidebar.length }}}hidden{{{ end }}}">
		{{{ each widgets.sidebar }}}
		{{widgets.sidebar.html}}
		{{{ end }}}
	</div>
</div>
<div data-widget-area="footer">
	{{{ each widgets.footer }}}
	{{widgets.footer.html}}
	{{{ end }}}
</div>
